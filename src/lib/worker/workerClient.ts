/**
 * Main-thread wrapper that:
 * 1. Decodes RAW files via libraw-wasm (sRGB 8-bit — smallest, most compatible)
 * 2. Sends decoded pixels to our Web Worker for the color science pipeline
 */

import LibRaw from "libraw-wasm";
import type {
	ImageMetadata,
	ProcessingOptions,
	WorkerResponse,
} from "#/lib/types";

export interface ProcessingResult {
	pixels: Uint8ClampedArray;
	width: number;
	height: number;
	metadata: ImageMetadata;
}

export type ProgressCallback = (stage: string, percent: number) => void;

let pipelineWorker: Worker | null = null;
let idCounter = 0;

function getPipelineWorker(): Worker {
	if (!pipelineWorker) {
		pipelineWorker = new Worker(
			new URL("./processing.worker.ts", import.meta.url),
			{ type: "module" },
		);
	}
	return pipelineWorker;
}

/**
 * Decode a RAW file using libraw-wasm on the main thread.
 *
 * Uses 8-bit sRGB output (smallest memory footprint, most compatible).
 * The pipeline will convert sRGB→linear→ProPhoto internally.
 */
async function decodeRaw(
	rawBuffer: ArrayBuffer,
	options: ProcessingOptions,
	onProgress?: ProgressCallback,
): Promise<{
	pixels: ArrayBuffer;
	width: number;
	height: number;
	metadata: ImageMetadata;
}> {
	onProgress?.("Decoding RAW", 0);

	const raw = new LibRaw();

	await raw.open(new Uint8Array(rawBuffer), {
		// 8-bit sRGB — smallest output, best compatibility
		outputBps: 8,
		outputColor: 1, // sRGB
		// Linear processing controls
		noAutoBright: true,
		useCameraWb: options.whiteBalance === "camera",
		useAutoWb: options.whiteBalance === "auto",
		bright: 1.0,
		halfSize: true, // always half-size to stay within memory budget
		userQual: 0, // bilinear demosaic — fastest, least memory
		highlight: 0, // clip highlights (cheapest mode)
	});

	onProgress?.("Extracting metadata", 3);
	const meta = await raw.metadata(true);

	// libraw-wasm metadata shape can vary — extract what we can
	const metaWidth = Number(meta?.width) || 0;
	const metaHeight = Number(meta?.height) || 0;

	const metadata: ImageMetadata = {
		make: String(meta?.make ?? "Unknown"),
		model: String(meta?.model ?? "Unknown"),
		width: metaWidth,
		height: metaHeight,
		iso: meta?.iso_speed != null ? Number(meta.iso_speed) : undefined,
		shutter: meta?.shutter != null ? Number(meta.shutter) : undefined,
		aperture: meta?.aperture != null ? Number(meta.aperture) : undefined,
		focalLength: meta?.focal_len != null ? Number(meta.focal_len) : undefined,
		fileName: "",
		fileSize: rawBuffer.byteLength,
	};

	onProgress?.("Getting pixel data", 6);
	const imageData = await raw.imageData();

	// libraw-wasm may return the pixel data in various forms depending on version:
	// - Uint8Array / Uint16Array directly
	// - An object with { data, width, height } or similar shape
	// - An ArrayBuffer
	// We need to extract the raw bytes regardless.
	let pixelBytes: Uint8Array;

	if (imageData instanceof Uint8Array) {
		pixelBytes = imageData;
	} else if (imageData instanceof ArrayBuffer) {
		pixelBytes = new Uint8Array(imageData);
	} else if (ArrayBuffer.isView(imageData)) {
		pixelBytes = new Uint8Array(
			(imageData as ArrayBufferView).buffer,
			(imageData as ArrayBufferView).byteOffset,
			(imageData as ArrayBufferView).byteLength,
		);
	} else if (imageData && typeof imageData === "object") {
		// Object wrapper — look for common property names
		const obj = imageData as Record<string, unknown>;
		const innerData = obj.data ?? obj.pixels ?? obj.buffer ?? obj.image;
		if (innerData instanceof Uint8Array) {
			pixelBytes = innerData;
		} else if (innerData instanceof ArrayBuffer) {
			pixelBytes = new Uint8Array(innerData);
		} else if (ArrayBuffer.isView(innerData)) {
			pixelBytes = new Uint8Array(
				(innerData as ArrayBufferView).buffer,
				(innerData as ArrayBufferView).byteOffset,
				(innerData as ArrayBufferView).byteLength,
			);
		} else {
			// Log all keys so we can debug further
			const keys = Object.keys(obj).join(", ");
			throw new Error(
				`imageData is an object with keys: [${keys}]. ` +
					`First value types: ${Object.entries(obj)
						.slice(0, 5)
						.map(([k, v]) => `${k}=${Object.prototype.toString.call(v)}`)
						.join(", ")}`,
			);
		}
		// Also try to extract dimensions from the object
		if (typeof obj.width === "number" && obj.width > 0) {
			metadata.width = obj.width;
		}
		if (typeof obj.height === "number" && obj.height > 0) {
			metadata.height = obj.height;
		}
	} else {
		throw new Error(
			`Unexpected imageData type: ${typeof imageData}, ` +
				`toString=${Object.prototype.toString.call(imageData)}`,
		);
	}

	if (pixelBytes.length === 0) {
		throw new Error("libraw-wasm returned empty image data");
	}

	const totalPixels = pixelBytes.length / 3;

	// Determine actual output dimensions.
	// With halfSize, output is roughly half the sensor size. Metadata may report
	// either the original or the half-size dims depending on the libraw-wasm version.
	let width = metaWidth;
	let height = metaHeight;

	if (width > 0 && height > 0 && width * height === totalPixels) {
		// Metadata matches — use as-is
	} else if (
		width > 0 &&
		height > 0 &&
		Math.round(width / 2) * Math.round(height / 2) === totalPixels
	) {
		// Metadata reports original; imageData is half-size
		width = Math.round(width / 2);
		height = Math.round(height / 2);
	} else if (totalPixels > 0) {
		// Fallback: compute from pixel count + aspect ratio
		const aspect = width > 0 && height > 0 ? width / height : 1.5;
		height = Math.round(Math.sqrt(totalPixels / aspect));
		width = Math.round(totalPixels / height);
		// Ensure exact match
		if (width * height !== totalPixels) {
			width = totalPixels / height;
		}
	} else {
		throw new Error("Cannot determine image dimensions from decoded data");
	}

	metadata.width = width;
	metadata.height = height;

	return {
		pixels: pixelBytes.buffer,
		width,
		height,
		metadata,
	};
}

/**
 * Run the color pipeline in the Web Worker.
 */
function runPipelineInWorker(
	pixelBuffer: ArrayBuffer,
	width: number,
	height: number,
	options: ProcessingOptions,
	onProgress?: ProgressCallback,
): Promise<{ pixels: Uint8ClampedArray; width: number; height: number }> {
	return new Promise((resolve, reject) => {
		const w = getPipelineWorker();
		const id = String(++idCounter);

		const handler = (e: MessageEvent<WorkerResponse>) => {
			const msg = e.data;
			if (msg.id !== id) return;

			if (msg.type === "progress") {
				onProgress?.(msg.stage ?? "", msg.percent ?? 0);
			} else if (msg.type === "result") {
				w.removeEventListener("message", handler);
				resolve({
					pixels: msg.pixels ?? new Uint8ClampedArray(0),
					width: msg.width ?? 0,
					height: msg.height ?? 0,
				});
			} else if (msg.type === "error") {
				w.removeEventListener("message", handler);
				reject(new Error(msg.error ?? "Worker error"));
			}
		};

		w.addEventListener("message", handler);
		w.postMessage(
			{
				id,
				type: "process",
				pixelBuffer,
				width,
				height,
				options,
			},
			{ transfer: [pixelBuffer] },
		);
	});
}

/**
 * Process a RAW image: decode on main thread, color pipeline in worker.
 *
 * The rawBuffer is consumed — callers must not reuse it after this call.
 */
export async function processImage(
	rawBuffer: ArrayBuffer,
	options: ProcessingOptions,
	onProgress?: ProgressCallback,
): Promise<ProcessingResult> {
	// Step 1: Decode RAW → sRGB 8-bit (main thread; libraw-wasm uses its own worker)
	const decoded = await decodeRaw(rawBuffer, options, onProgress);
	const { metadata } = decoded;

	// Step 2: Transfer pixel buffer to our worker for the color pipeline
	const result = await runPipelineInWorker(
		decoded.pixels,
		decoded.width,
		decoded.height,
		options,
		onProgress,
	);

	return {
		pixels: result.pixels,
		width: result.width,
		height: result.height,
		metadata,
	};
}

/**
 * Terminate the pipeline worker (for cleanup).
 */
export function terminateWorker(): void {
	pipelineWorker?.terminate();
	pipelineWorker = null;
}
