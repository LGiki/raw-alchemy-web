export type LogSpace =
	| "F-Log"
	| "F-Log2"
	| "V-Log"
	| "N-Log"
	| "L-Log"
	| "Canon Log 2"
	| "Canon Log 3"
	| "S-Log3"
	| "S-Log3.Cine"
	| "Arri LogC3"
	| "Arri LogC4"
	| "Log3G10"
	| "D-Log";

export type MeteringMode =
	| "average"
	| "center-weighted"
	| "highlight-safe"
	| "hybrid"
	| "matrix";

export interface ProcessingOptions {
	logSpace: LogSpace;
	lutData?: LutData;
	exposureMode: "auto" | "manual";
	meteringMode: MeteringMode;
	manualEV: number;
	whiteBalance: "camera" | "auto";
	exportFormat: "jpeg" | "png";
	exportQuality: number;
	halfSize?: boolean;
}

export interface ProcessedImage {
	pixels: Uint8ClampedArray;
	width: number;
	height: number;
}

export interface ImageMetadata {
	make: string;
	model: string;
	width: number;
	height: number;
	iso?: number;
	shutter?: number;
	aperture?: number;
	focalLength?: number;
	fileName: string;
	fileSize: number;
}

export interface LutData {
	title: string;
	size: number;
	domainMin: Float32Array;
	domainMax: Float32Array;
	table: Float32Array;
}

export const LOG_SPACE_TO_GAMUT: Record<LogSpace, string> = {
	"F-Log": "F-Gamut",
	"F-Log2": "F-Gamut",
	"V-Log": "V-Gamut",
	"N-Log": "N-Gamut",
	"L-Log": "BT.2020",
	"Canon Log 2": "Cinema Gamut",
	"Canon Log 3": "Cinema Gamut",
	"S-Log3": "S-Gamut3",
	"S-Log3.Cine": "S-Gamut3.Cine",
	"Arri LogC3": "ARRI Wide Gamut 3",
	"Arri LogC4": "ARRI Wide Gamut 4",
	Log3G10: "REDWideGamutRGB",
	"D-Log": "DJI D-Gamut",
};

export const LOG_ENCODING_MAP: Partial<Record<LogSpace, string>> = {
	"S-Log3.Cine": "S-Log3",
};

export const LOG_SPACE_OPTIONS: LogSpace[] = [
	"F-Log",
	"F-Log2",
	"V-Log",
	"S-Log3",
	"S-Log3.Cine",
	"Canon Log 2",
	"Canon Log 3",
	"Arri LogC3",
	"Arri LogC4",
	"N-Log",
	"L-Log",
	"Log3G10",
	"D-Log",
];

export const METERING_MODE_OPTIONS: { value: MeteringMode; label: string }[] = [
	{ value: "average", label: "Average" },
	{ value: "center-weighted", label: "Center-Weighted" },
	{ value: "highlight-safe", label: "Highlight Safe (ETTR)" },
	{ value: "hybrid", label: "Hybrid" },
	{ value: "matrix", label: "Matrix" },
];

export interface WorkerRequest {
	id: string;
	type: "process" | "cancel";
	pixelBuffer?: ArrayBuffer;
	width?: number;
	height?: number;
	options?: ProcessingOptions;
}

export interface WorkerResponse {
	id: string;
	type: "progress" | "result" | "error";
	stage?: string;
	percent?: number;
	pixels?: Uint8ClampedArray;
	width?: number;
	height?: number;
	metadata?: ImageMetadata;
	error?: string;
}
