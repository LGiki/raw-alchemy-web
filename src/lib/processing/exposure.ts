/**
 * Exposure adjustment and saturation/contrast boost.
 * Ported from Raw-Alchemy's utils.py.
 */

import { getProPhotoLuminanceCoeffs } from "./colorMatrices";

/**
 * Apply gain (multiply) to all pixel values in-place.
 */
export function applyGainInPlace(pixels: Float32Array, gain: number): void {
	for (let i = 0; i < pixels.length; i++) {
		pixels[i] *= gain;
	}
}

/**
 * Apply saturation and contrast adjustment in-place.
 * Uses ProPhoto RGB luminance coefficients.
 * pivot = 0.18 (middle gray)
 */
export function applySaturationContrastInPlace(
	pixels: Float32Array,
	saturation = 1.25,
	contrast = 1.1,
): void {
	const coeffs = getProPhotoLuminanceCoeffs();
	const cr = coeffs[0];
	const cg = coeffs[1];
	const cb = coeffs[2];
	const pivot = 0.18;

	for (let i = 0; i < pixels.length; i += 3) {
		const r = pixels[i];
		const g = pixels[i + 1];
		const b = pixels[i + 2];

		// Luminance
		const lum = r * cr + g * cg + b * cb;

		// Saturation: out = lum + (in - lum) * sat
		let rr = lum + (r - lum) * saturation;
		let gg = lum + (g - lum) * saturation;
		let bb = lum + (b - lum) * saturation;

		// Contrast: out = (in - pivot) * contrast + pivot
		rr = (rr - pivot) * contrast + pivot;
		gg = (gg - pivot) * contrast + pivot;
		bb = (bb - pivot) * contrast + pivot;

		// Clip negative values
		pixels[i] = rr < 0 ? 0 : rr;
		pixels[i + 1] = gg < 0 ? 0 : gg;
		pixels[i + 2] = bb < 0 ? 0 : bb;
	}
}

/**
 * Clamp pixel values to a minimum (for log encoding safety).
 */
export function clampMinInPlace(pixels: Float32Array, min: number): void {
	for (let i = 0; i < pixels.length; i++) {
		if (pixels[i] < min) pixels[i] = min;
	}
}
