/**
 * Main image processing pipeline.
 * Orchestrates: sRGB decode -> linearize -> ProPhoto -> exposure -> sat/contrast -> gamut -> log -> LUT -> output
 *
 * Memory-conscious: operates in-place on a single Float32Array wherever possible.
 */

import type { LutData, ProcessingOptions } from "#/lib/types";
import { LOG_SPACE_TO_GAMUT } from "#/lib/types";
import {
	floatToRGBA,
	srgbToLinearInPlace,
	uint8ToFloat32,
} from "./colorConversion";
import {
	applyMatrixInPlace,
	getGamutMatrix,
	getSRGBToProPhotoMatrix,
} from "./colorMatrices";
import {
	applyGainInPlace,
	applySaturationContrastInPlace,
	clampMinInPlace,
} from "./exposure";
import { applyLogCurveInPlace } from "./logCurves";
import { applyLutInPlace } from "./lutInterpolation";
import { calculateGain } from "./metering";

export interface PipelineResult {
	pixels: Uint8ClampedArray;
	width: number;
	height: number;
}

type ProgressCallback = (stage: string, percent: number) => void;

/**
 * Run the full processing pipeline on decoded pixel data.
 *
 * Input: sRGB gamma-encoded 8-bit RGB from libraw-wasm (the safest, most
 * memory-efficient output mode).
 *
 * Pipeline:
 *   1. uint8 → float32 [0,1]
 *   2. sRGB EOTF (gamma → linear)
 *   3. sRGB gamut → ProPhoto RGB gamut
 *   4. Exposure (auto metering or manual EV)
 *   5. Saturation + contrast boost
 *   6. ProPhoto → target gamut (matrix)
 *   7. Log curve encoding
 *   8. LUT application (tetrahedral)
 *   9. float32 → uint8 RGBA for canvas
 */
export function runPipeline(
	rawPixels: Uint8Array,
	width: number,
	height: number,
	options: ProcessingOptions,
	onProgress?: ProgressCallback,
): PipelineResult {
	// Step 1: uint8 → float32
	onProgress?.("Converting to float", 5);
	const pixels = uint8ToFloat32(rawPixels);
	// rawPixels is no longer needed — GC-eligible once caller drops its ref.

	// Step 2: sRGB gamma → linear light (in-place)
	onProgress?.("Linearizing sRGB", 10);
	srgbToLinearInPlace(pixels);

	// Step 3: sRGB linear → ProPhoto RGB linear (in-place)
	onProgress?.("Converting to ProPhoto", 13);
	applyMatrixInPlace(pixels, getSRGBToProPhotoMatrix());

	// Step 4: Exposure (in-place)
	onProgress?.("Adjusting exposure", 20);
	if (options.exposureMode === "manual") {
		applyGainInPlace(pixels, 2 ** options.manualEV);
	} else {
		const gain = calculateGain(pixels, width, height, options.meteringMode);
		applyGainInPlace(pixels, gain);
	}

	// Step 5: Saturation and contrast boost (in-place)
	onProgress?.("Applying saturation/contrast", 35);
	applySaturationContrastInPlace(pixels, 1.25, 1.1);

	// Step 6+7: ProPhoto → target gamut + log encoding (in-place)
	onProgress?.("Color space transform", 50);
	const gamutName = LOG_SPACE_TO_GAMUT[options.logSpace];
	applyMatrixInPlace(pixels, getGamutMatrix(gamutName));
	clampMinInPlace(pixels, 1e-6);
	applyLogCurveInPlace(pixels, options.logSpace);

	// Step 8: LUT application (in-place)
	if (options.lutData) {
		onProgress?.("Applying LUT", 70);
		applyLutInPlace(pixels, options.lutData);
	}

	// Step 9: float32 → 8-bit RGBA for canvas
	onProgress?.("Generating output", 90);
	const rgba = floatToRGBA(pixels, width, height);

	onProgress?.("Complete", 100);
	return { pixels: rgba, width, height };
}

export type { LutData };
