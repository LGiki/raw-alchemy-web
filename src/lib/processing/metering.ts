/**
 * Metering strategies for auto-exposure.
 * Ported from Raw-Alchemy's metering.py.
 */

import type { MeteringMode } from "#/lib/types";
import { getProPhotoLuminanceCoeffs } from "./colorMatrices";

const lumaCoeffs = getProPhotoLuminanceCoeffs();

/**
 * Downsample pixel buffer by stepping — returns a view-like subset.
 * Returns { data: Float32Array, width, height } at reduced resolution.
 */
function subsample(
	pixels: Float32Array,
	width: number,
	height: number,
	targetSize = 1024,
): { lum: Float32Array; w: number; h: number } {
	const step = Math.max(1, Math.max(width, height) / targetSize) | 0;
	const w = Math.ceil(width / step);
	const h = Math.ceil(height / step);
	const lum = new Float32Array(w * h);

	const lr = lumaCoeffs[0];
	const lg = lumaCoeffs[1];
	const lb = lumaCoeffs[2];

	let idx = 0;
	for (let y = 0; y < height; y += step) {
		for (let x = 0; x < width; x += step) {
			const si = (y * width + x) * 3;
			lum[idx++] = pixels[si] * lr + pixels[si + 1] * lg + pixels[si + 2] * lb;
		}
	}

	return { lum: lum.subarray(0, idx), w, h };
}

function subsampleRGB(
	pixels: Float32Array,
	width: number,
	height: number,
	targetSize = 1024,
): { data: Float32Array; w: number; h: number } {
	const step = Math.max(1, Math.max(width, height) / targetSize) | 0;
	const w = Math.ceil(width / step);
	const h = Math.ceil(height / step);
	const data = new Float32Array(w * h * 3);

	let idx = 0;
	for (let y = 0; y < height; y += step) {
		for (let x = 0; x < width; x += step) {
			const si = (y * width + x) * 3;
			data[idx++] = pixels[si];
			data[idx++] = pixels[si + 1];
			data[idx++] = pixels[si + 2];
		}
	}

	return { data: data.subarray(0, idx), w, h };
}

function percentile(arr: Float32Array, p: number): number {
	const sorted = Float32Array.from(arr).sort();
	const idx = ((p / 100) * (sorted.length - 1)) | 0;
	return sorted[idx];
}

// --- Average metering (geometric mean) ---

function averageMetering(
	pixels: Float32Array,
	width: number,
	height: number,
): number {
	const { lum } = subsample(pixels, width, height);
	let sumLog = 0;
	for (let i = 0; i < lum.length; i++) {
		sumLog += Math.log(Math.max(lum[i], 1e-10) + 1e-6);
	}
	const avgLum = Math.exp(sumLog / lum.length);
	if (avgLum < 0.0001) return 1.0;
	return Math.min(Math.max(0.18 / avgLum, 1.0), 50.0);
}

// --- Center-weighted metering ---

function centerWeightedMetering(
	pixels: Float32Array,
	width: number,
	height: number,
): number {
	const { lum, w, h } = subsample(pixels, width, height);
	const cy = h / 2;
	const cx = w / 2;
	const sigma = Math.min(h, w) / 2;
	const sigma2x2 = 2 * sigma * sigma;

	let weightedSum = 0;
	let weightSum = 0;

	for (let y = 0; y < h; y++) {
		for (let x = 0; x < w; x++) {
			const distSq = (x - cx) ** 2 + (y - cy) ** 2;
			const weight = Math.exp(-distSq / sigma2x2);
			weightedSum += lum[y * w + x] * weight;
			weightSum += weight;
		}
	}

	const avgLum = weightedSum / weightSum;
	if (avgLum < 1e-6) return 1.0;
	return Math.min(Math.max(0.18 / avgLum, 0.1), 100.0);
}

// --- Highlight-safe metering (ETTR) ---

function highlightSafeMetering(
	pixels: Float32Array,
	width: number,
	height: number,
): number {
	const { data, w, h } = subsampleRGB(pixels, width, height);
	const len = w * h;
	const maxVals = new Float32Array(len);

	for (let i = 0; i < len; i++) {
		const si = i * 3;
		maxVals[i] = Math.max(data[si], data[si + 1], data[si + 2]);
	}

	const p99 = percentile(maxVals, 99);
	if (p99 < 1e-6) return 1.0;
	return 0.9 / p99;
}

// --- Hybrid metering (average + highlight limiting) ---

function hybridMetering(
	pixels: Float32Array,
	width: number,
	height: number,
): number {
	const { lum } = subsample(pixels, width, height);
	const { data, w, h } = subsampleRGB(pixels, width, height);

	// Average luminance
	let sumLog = 0;
	for (let i = 0; i < lum.length; i++) {
		sumLog += Math.log(Math.max(lum[i], 1e-10) + 1e-6);
	}
	const avgLum = Math.exp(sumLog / lum.length);
	const baseGain = 0.18 / (avgLum + 1e-6);

	// Highlight check
	const len = w * h;
	const maxVals = new Float32Array(len);
	for (let i = 0; i < len; i++) {
		const si = i * 3;
		maxVals[i] = Math.max(data[si], data[si + 1], data[si + 2]);
	}

	const p99 = percentile(maxVals, 99);
	const potentialPeak = p99 * baseGain;
	const maxAllowedPeak = 6.0;

	let gain = baseGain;
	if (potentialPeak > maxAllowedPeak) {
		gain = maxAllowedPeak / p99;
	}

	return Math.min(Math.max(gain, 0.1), 100.0);
}

// --- Matrix metering (7x7 zone) ---

function matrixMetering(
	pixels: Float32Array,
	width: number,
	height: number,
): number {
	const { lum, w, h } = subsample(pixels, width, height);
	const { data } = subsampleRGB(pixels, width, height);

	const gridSize = 7;
	const gridH = (h / gridSize) | 0;
	const gridW = (w / gridSize) | 0;

	if (gridH === 0 || gridW === 0) return 1.0;

	const gridLums = new Float64Array(gridSize * gridSize);

	for (let gi = 0; gi < gridSize; gi++) {
		for (let gj = 0; gj < gridSize; gj++) {
			let sum = 0;
			let count = 0;
			for (let y = gi * gridH; y < (gi + 1) * gridH && y < h; y++) {
				for (let x = gj * gridW; x < (gj + 1) * gridW && x < w; x++) {
					sum += lum[y * w + x];
					count++;
				}
			}
			gridLums[gi * gridSize + gj] = count > 0 ? sum / count : 0;
		}
	}

	// Weights: center bias + highlight suppression + shadow boost
	const weights = new Float64Array(gridSize * gridSize).fill(1);
	const center = (gridSize - 1) / 2;
	const sigma = gridSize / 2.5;

	for (let gi = 0; gi < gridSize; gi++) {
		for (let gj = 0; gj < gridSize; gj++) {
			const distSq = (gj - center) ** 2 + (gi - center) ** 2;
			const centerBias = Math.exp(-distSq / (2 * sigma * sigma));
			weights[gi * gridSize + gj] *= 1 + centerBias * 1.5;
		}
	}

	// Highlight suppression (top 10% of zones)
	const sortedLums = Float64Array.from(gridLums).sort();
	const p90 = sortedLums[Math.floor(sortedLums.length * 0.9)];
	const p10 = sortedLums[Math.floor(sortedLums.length * 0.1)];

	for (let k = 0; k < gridLums.length; k++) {
		if (gridLums[k] > p90) weights[k] *= 0.2;
		if (gridLums[k] < p10) weights[k] *= 1.2;
	}

	// Weighted average
	let weightedSum = 0;
	let weightSum = 0;
	for (let k = 0; k < gridLums.length; k++) {
		weightedSum += gridLums[k] * weights[k];
		weightSum += weights[k];
	}

	const avgLum = weightedSum / weightSum;
	if (avgLum < 1e-6) return 1.0;
	let gain = 0.18 / avgLum;

	// Highlight protection (same as hybrid)
	const len = (w * h) | 0;
	const maxVals = new Float32Array(len);
	for (let i = 0; i < len; i++) {
		const si = i * 3;
		maxVals[i] = Math.max(data[si], data[si + 1], data[si + 2]);
	}

	const maxP99 = percentile(maxVals, 99);
	const potentialPeak = maxP99 * gain;
	if (potentialPeak > 6.0) {
		gain = 6.0 / maxP99;
	}

	return Math.min(Math.max(gain, 0.1), 100.0);
}

// --- Dispatch ---

export function calculateGain(
	pixels: Float32Array,
	width: number,
	height: number,
	mode: MeteringMode,
): number {
	switch (mode) {
		case "average":
			return averageMetering(pixels, width, height);
		case "center-weighted":
			return centerWeightedMetering(pixels, width, height);
		case "highlight-safe":
			return highlightSafeMetering(pixels, width, height);
		case "hybrid":
			return hybridMetering(pixels, width, height);
		case "matrix":
			return matrixMetering(pixels, width, height);
	}
}
