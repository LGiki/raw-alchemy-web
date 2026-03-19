/**
 * Web Worker for the color science pipeline.
 * Receives sRGB 8-bit pixel data from the main thread and runs the full
 * color pipeline (linearize → ProPhoto → exposure → gamut → log → LUT → output).
 */

import { runPipeline } from "#/lib/processing/pipeline";
import type { WorkerRequest, WorkerResponse } from "#/lib/types";

function postResponse(msg: WorkerResponse) {
	const transferables: Transferable[] = [];
	if (msg.pixels) transferables.push(msg.pixels.buffer);
	self.postMessage(msg, { transfer: transferables });
}

function progress(id: string, stage: string, percent: number) {
	postResponse({ id, type: "progress", stage, percent });
}

function processPixels(req: WorkerRequest) {
	const { id, pixelBuffer, width, height, options } = req;

	if (!pixelBuffer || !options) {
		postResponse({
			id,
			type: "error",
			error: `Missing required data: pixelBuffer=${!!pixelBuffer} options=${!!options}`,
		});
		return;
	}

	if (!width || !height) {
		postResponse({
			id,
			type: "error",
			error: `Invalid dimensions: ${width}x${height}, buffer size=${pixelBuffer.byteLength}`,
		});
		return;
	}

	try {
		progress(id, "Running color pipeline", 5);

		const rawPixels = new Uint8Array(pixelBuffer);

		const result = runPipeline(
			rawPixels,
			width,
			height,
			options,
			(stage, percent) => {
				const overall = 5 + (percent / 100) * 95;
				progress(id, stage, overall);
			},
		);

		postResponse({
			id,
			type: "result",
			pixels: result.pixels,
			width: result.width,
			height: result.height,
		});
	} catch (err) {
		postResponse({
			id,
			type: "error",
			error: err instanceof Error ? err.message : String(err),
		});
	}
}

self.onmessage = (e: MessageEvent<WorkerRequest>) => {
	if (e.data.type === "process") {
		processPixels(e.data);
	}
};
