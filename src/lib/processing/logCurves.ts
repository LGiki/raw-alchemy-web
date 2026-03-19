/**
 * Log curve encoding functions matching the colour-science library.
 * Each function maps linear scene-referred values to log-encoded values [0,1].
 */

import type { LogSpace } from "#/lib/types";

const log10 = Math.log10;
const log2 = Math.log2;
const ln2 = Math.LN2;

// --- Fujifilm ---

function encodeFLog(x: number): number {
	return x >= 0.00089
		? 0.344676 * log10(0.555556 * x + 0.009468) + 0.790453
		: 8.735631 * x + 0.092864;
}

function encodeFLog2(x: number): number {
	return x >= 0.000889
		? 0.391007 * log10(0.533333 * x + 0.003) + 0.77558
		: 5.367655 * x + 0.092782;
}

// --- Panasonic ---

function encodeVLog(x: number): number {
	return x >= 0.01 ? 0.241514 * log10(x + 0.00873) + 0.598206 : 5.6 * x + 0.125;
}

// --- Sony ---
// S-Log3 applies in_reflection normalization (divide by 0.9)

function encodeSLog3(x: number): number {
	const t = x / 0.9;
	return t >= 0.01125
		? (420.0 + log10((t + 0.01) / 0.19) * 261.5) / 1023.0
		: ((t * (171.2102946929 - 95.0)) / 0.01125 + 95.0) / 1023.0;
}

// --- Canon ---
// Canon Log 2 & 3 apply in_reflection normalization

function encodeCanonLog2(x: number): number {
	const t = x / 0.9;
	return t >= 0
		? 0.092864 + 0.24136077 * log10(87.09937546 * t + 1)
		: 0.092864 - 0.24136077 * log10(-87.09937546 * t + 1);
}

function encodeCanonLog3(x: number): number {
	const t = x / 0.9;
	if (t >= 0.014) return 0.42889912 * log10(14.98325 * t + 1) + 0.069886632;
	if (t >= -0.014) return 2.3069815 * t + 0.073059361;
	return -(0.42889912 * log10(-14.98325 * t + 1) + 0.069886632);
}

// --- ARRI ---

function encodeARRILogC3(x: number): number {
	// EI 800, SUP 3.x constants
	const cut = 0.010591;
	const a = 5.555556,
		b = 0.052272,
		c = 0.24719,
		d = 0.385537;
	const e = 5.367655,
		f = 0.092809;
	return x >= cut ? c * log10(a * x + b) + d : e * x + f;
}

// LogC4 constants (precomputed from spec)
const LC4_A = (2 ** 18 - 16) / 117.45;
const LC4_B = (1023 - 95) / 1023;
const LC4_C = 95 / 1023;
const LC4_S = (7 * ln2 * 2 ** (7 - (14 * LC4_C) / LC4_B)) / (LC4_A * LC4_B);
const LC4_T = (2 ** (14 * (-LC4_C / LC4_B) + 6) - 64) / LC4_A;

function encodeARRILogC4(x: number): number {
	if (x >= LC4_T) {
		return ((log2(x * LC4_A + 64) - 6) / 14) * LC4_B + LC4_C;
	}
	const yAtT = ((log2(LC4_T * LC4_A + 64) - 6) / 14) * LC4_B + LC4_C;
	return (x - LC4_T) * LC4_S + yAtT;
}

// --- Nikon ---

function encodeNLog(x: number): number {
	const cut = 328 / 1023;
	return x >= cut
		? (150 * log10(x) + 619) / 1023
		: (1000 * x ** (1 / 3)) / 1023;
}

// --- Leica ---

function encodeLLog(x: number): number {
	return x >= 0.006 ? 0.432699 * log10(27.18 * x + 1) + 0.0929 : 8.0 * x + 0.09;
}

// --- RED ---

function encodeLog3G10(x: number): number {
	const shifted = x + 0.01;
	return shifted >= 0
		? 0.224282 * log10(shifted * 155.975327 + 1)
		: -0.224282 * log10(-shifted * 155.975327 + 1);
}

// --- DJI ---

function encodeDLog(x: number): number {
	return x >= 0.0078
		? 0.256663 * log10(0.9892 * x + 0.0108) + 0.584555
		: 6.025 * x + 0.0929;
}

// --- Dispatch ---

const ENCODERS: Record<string, (x: number) => number> = {
	"F-Log": encodeFLog,
	"F-Log2": encodeFLog2,
	"V-Log": encodeVLog,
	"S-Log3": encodeSLog3,
	"Canon Log 2": encodeCanonLog2,
	"Canon Log 3": encodeCanonLog3,
	"Arri LogC3": encodeARRILogC3,
	"Arri LogC4": encodeARRILogC4,
	"N-Log": encodeNLog,
	"L-Log": encodeLLog,
	Log3G10: encodeLog3G10,
	"D-Log": encodeDLog,
};

/**
 * Apply log curve encoding to pixels in-place.
 * Handles the LOG_ENCODING_MAP (e.g., S-Log3.Cine uses S-Log3 encoding).
 */
export function applyLogCurveInPlace(
	pixels: Float32Array,
	logSpace: LogSpace,
): void {
	// Map composite names to their encoding function
	const encodingName =
		logSpace === "S-Log3.Cine" ? "S-Log3" : (logSpace as string);
	const encode = ENCODERS[encodingName];
	if (!encode) throw new Error(`Unknown log curve: ${logSpace}`);

	for (let i = 0; i < pixels.length; i++) {
		pixels[i] = encode(pixels[i]);
	}
}
