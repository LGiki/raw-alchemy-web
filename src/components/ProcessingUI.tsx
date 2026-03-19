import { useCallback, useState } from "react";
import type {
	ImageMetadata,
	LogSpace,
	LutData,
	MeteringMode,
	ProcessingOptions,
} from "#/lib/types";
import { processImage } from "#/lib/worker/workerClient";
import ControlPanel from "./ControlPanel";
import FileDropZone from "./FileDropZone";
import ImagePreview from "./ImagePreview";
import MetadataDisplay from "./MetadataDisplay";

export default function ProcessingUI() {
	// Only store the File object — read its bytes fresh each time to avoid
	// keeping a large ArrayBuffer pinned in React state.
	const [file, setFile] = useState<File | null>(null);

	// Settings
	const [logSpace, setLogSpace] = useState<LogSpace>("V-Log");
	const [lutData, setLutData] = useState<LutData | null>(null);
	const [exposureMode, setExposureMode] = useState<"auto" | "manual">("auto");
	const [meteringMode, setMeteringMode] = useState<MeteringMode>("hybrid");
	const [manualEV, setManualEV] = useState(0);
	const [whiteBalance, setWhiteBalance] = useState<"camera" | "auto">("camera");
	const [exportFormat, setExportFormat] = useState<"jpeg" | "png">("jpeg");
	const [exportQuality, setExportQuality] = useState(95);

	// Processing state
	const [processing, setProcessing] = useState(false);
	const [progress, setProgress] = useState<{
		stage: string;
		percent: number;
	} | null>(null);
	const [error, setError] = useState<string | null>(null);

	// Result state
	const [resultPixels, setResultPixels] = useState<Uint8ClampedArray | null>(
		null,
	);
	const [resultWidth, setResultWidth] = useState(0);
	const [resultHeight, setResultHeight] = useState(0);
	const [metadata, setMetadata] = useState<ImageMetadata | null>(null);

	const handleFile = useCallback((f: File) => {
		setFile(f);
		setError(null);
		setResultPixels(null);
		setMetadata(null);
	}, []);

	const handleProcess = useCallback(async () => {
		if (!file) return;

		setProcessing(true);
		setError(null);
		setProgress({ stage: "Reading file", percent: 0 });

		try {
			// Read fresh from File each time — the ArrayBuffer is consumed by
			// the pipeline and never stored in state.
			const rawBuffer = await file.arrayBuffer();

			const options: ProcessingOptions = {
				logSpace,
				lutData: lutData ?? undefined,
				exposureMode,
				meteringMode,
				manualEV,
				whiteBalance,
				exportFormat,
				exportQuality,
				halfSize: true, // always decode at half resolution to stay within memory budget
			};

			const result = await processImage(rawBuffer, options, (stage, percent) =>
				setProgress({ stage, percent }),
			);

			setResultPixels(result.pixels);
			setResultWidth(result.width);
			setResultHeight(result.height);
			setMetadata({
				...result.metadata,
				fileName: file.name,
				fileSize: file.size,
			});
			setProgress(null);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Processing failed");
			setProgress(null);
		} finally {
			setProcessing(false);
		}
	}, [
		file,
		logSpace,
		lutData,
		exposureMode,
		meteringMode,
		manualEV,
		whiteBalance,
		exportFormat,
		exportQuality,
	]);

	return (
		<div className="flex flex-col gap-4 lg:flex-row">
			{/* Main area */}
			<div className="min-w-0 flex-1 space-y-4">
				{resultPixels ? (
					<ImagePreview
						pixels={resultPixels}
						width={resultWidth}
						height={resultHeight}
					/>
				) : file ? (
					<div className="flex min-h-[400px] flex-col items-center justify-center rounded-2xl border border-(--line) bg-(--surface)">
						<p className="text-sm font-semibold text-(--sea-ink)">
							{file.name}
						</p>
						<p className="mt-1 text-xs text-(--sea-ink-soft)">
							{(file.size / (1024 * 1024)).toFixed(1)} MB
						</p>
						<p className="mt-3 text-xs text-(--sea-ink-soft)">
							Configure settings and click Process
						</p>
					</div>
				) : (
					<FileDropZone onFile={handleFile} />
				)}

				{metadata && <MetadataDisplay metadata={metadata} />}
			</div>

			{/* Sidebar */}
			<ControlPanel
				logSpace={logSpace}
				onLogSpaceChange={setLogSpace}
				lutData={lutData}
				onLutLoad={setLutData}
				exposureMode={exposureMode}
				onExposureModeChange={setExposureMode}
				meteringMode={meteringMode}
				onMeteringModeChange={setMeteringMode}
				manualEV={manualEV}
				onManualEVChange={setManualEV}
				whiteBalance={whiteBalance}
				onWhiteBalanceChange={setWhiteBalance}
				exportFormat={exportFormat}
				onExportFormatChange={setExportFormat}
				exportQuality={exportQuality}
				onExportQualityChange={setExportQuality}
				onProcess={handleProcess}
				processing={processing}
				hasFile={!!file}
				resultPixels={resultPixels}
				resultWidth={resultWidth}
				resultHeight={resultHeight}
				fileName={file?.name ?? "image"}
				error={error}
				progress={progress}
			/>
		</div>
	);
}
