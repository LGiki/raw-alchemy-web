/**
 * sRGB gamma encoding: linear [0,1] -> sRGB [0,1]
 */
export function linearToSRGB(v: number): number {
	return v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1.0 / 2.4) - 0.055;
}

/**
 * Convert Float32Array RGB pixels (0-1) to Uint8ClampedArray RGBA for canvas.
 * The input is assumed to already be in display-ready encoding (e.g., after LUT).
 */
export function floatToRGBA(
	pixels: Float32Array,
	width: number,
	height: number,
): Uint8ClampedArray {
	const len = width * height;
	const out = new Uint8ClampedArray(len * 4);
	for (let i = 0; i < len; i++) {
		const si = i * 3;
		const di = i * 4;
		out[di] = Math.round(Math.min(Math.max(pixels[si], 0), 1) * 255);
		out[di + 1] = Math.round(Math.min(Math.max(pixels[si + 1], 0), 1) * 255);
		out[di + 2] = Math.round(Math.min(Math.max(pixels[si + 2], 0), 1) * 255);
		out[di + 3] = 255;
	}
	return out;
}

/**
 * Convert 16-bit interleaved RGB (Uint16Array from libraw) to Float32Array [0,1]
 */
export function uint16ToFloat32(data: Uint16Array): Float32Array {
	const out = new Float32Array(data.length);
	const scale = 1.0 / 65535.0;
	for (let i = 0; i < data.length; i++) {
		out[i] = data[i] * scale;
	}
	return out;
}

/**
 * Convert 8-bit interleaved RGB to Float32Array [0,1]
 */
export function uint8ToFloat32(data: Uint8Array): Float32Array {
	const out = new Float32Array(data.length);
	const scale = 1.0 / 255.0;
	for (let i = 0; i < data.length; i++) {
		out[i] = data[i] * scale;
	}
	return out;
}

/**
 * sRGB gamma decoding (EOTF): sRGB [0,1] -> linear [0,1], applied in-place.
 * Use this when libraw outputs sRGB gamma-encoded data and the pipeline
 * needs linear-light input.
 */
export function srgbToLinearInPlace(pixels: Float32Array): void {
	for (let i = 0; i < pixels.length; i++) {
		const v = pixels[i];
		pixels[i] = v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
	}
}
