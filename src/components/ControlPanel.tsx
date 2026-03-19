import { Loader2, Play } from "lucide-react";
import type { LogSpace, LutData, MeteringMode } from "#/lib/types";
import ExportButton from "./ExportButton";
import ExposureControl from "./ExposureControl";
import LogSpaceSelect from "./LogSpaceSelect";
import LutLoader from "./LutLoader";

interface Props {
	logSpace: LogSpace;
	onLogSpaceChange: (v: LogSpace) => void;
	lutData: LutData | null;
	onLutLoad: (v: LutData | null) => void;
	exposureMode: "auto" | "manual";
	onExposureModeChange: (v: "auto" | "manual") => void;
	meteringMode: MeteringMode;
	onMeteringModeChange: (v: MeteringMode) => void;
	manualEV: number;
	onManualEVChange: (v: number) => void;
	whiteBalance: "camera" | "auto";
	onWhiteBalanceChange: (v: "camera" | "auto") => void;
	exportFormat: "jpeg" | "png";
	onExportFormatChange: (v: "jpeg" | "png") => void;
	exportQuality: number;
	onExportQualityChange: (v: number) => void;
	onProcess: () => void;
	processing: boolean;
	hasFile: boolean;
	resultPixels: Uint8ClampedArray | null;
	resultWidth: number;
	resultHeight: number;
	fileName: string;
	error: string | null;
	progress: { stage: string; percent: number } | null;
}

export default function ControlPanel({
	logSpace,
	onLogSpaceChange,
	lutData,
	onLutLoad,
	exposureMode,
	onExposureModeChange,
	meteringMode,
	onMeteringModeChange,
	manualEV,
	onManualEVChange,
	whiteBalance,
	onWhiteBalanceChange,
	exportFormat,
	onExportFormatChange,
	exportQuality,
	onExportQualityChange,
	onProcess,
	processing,
	hasFile,
	resultPixels,
	resultWidth,
	resultHeight,
	fileName,
	error,
	progress,
}: Props) {
	return (
		<aside className="flex w-full flex-col gap-4 lg:w-72">
			<div className="island-shell space-y-4 rounded-2xl p-4">
				<p className="island-kicker mb-0">Settings</p>

				<LogSpaceSelect value={logSpace} onChange={onLogSpaceChange} />

				<LutLoader lutData={lutData} onLoad={onLutLoad} onError={() => {}} />

				<ExposureControl
					mode={exposureMode}
					onModeChange={onExposureModeChange}
					meteringMode={meteringMode}
					onMeteringChange={onMeteringModeChange}
					manualEV={manualEV}
					onEVChange={onManualEVChange}
				/>

				<div>
					<span className="mb-1 block text-xs font-semibold text-(--sea-ink-soft)">
						White Balance
					</span>
					<div className="flex gap-1">
						<button
							type="button"
							onClick={() => onWhiteBalanceChange("camera")}
							className={`control-btn flex-1 ${whiteBalance === "camera" ? "control-btn-active" : ""}`}
						>
							Camera
						</button>
						<button
							type="button"
							onClick={() => onWhiteBalanceChange("auto")}
							className={`control-btn flex-1 ${whiteBalance === "auto" ? "control-btn-active" : ""}`}
						>
							Auto
						</button>
					</div>
				</div>
			</div>

			<div className="island-shell space-y-4 rounded-2xl p-4">
				<p className="island-kicker mb-0">Output</p>

				<div>
					<span className="mb-1 block text-xs font-semibold text-(--sea-ink-soft)">
						Format
					</span>
					<div className="flex gap-1">
						<button
							type="button"
							onClick={() => onExportFormatChange("jpeg")}
							className={`control-btn flex-1 ${exportFormat === "jpeg" ? "control-btn-active" : ""}`}
						>
							JPEG
						</button>
						<button
							type="button"
							onClick={() => onExportFormatChange("png")}
							className={`control-btn flex-1 ${exportFormat === "png" ? "control-btn-active" : ""}`}
						>
							PNG
						</button>
					</div>
				</div>

				{exportFormat === "jpeg" && (
					<div>
						<label
							htmlFor="quality-slider"
							className="mb-1 block text-xs font-semibold text-(--sea-ink-soft)"
						>
							Quality: {exportQuality}%
						</label>
						<input
							id="quality-slider"
							type="range"
							min={50}
							max={100}
							step={5}
							value={exportQuality}
							onChange={(e) =>
								onExportQualityChange(Number.parseInt(e.target.value, 10))
							}
							className="w-full accent-(--lagoon)"
						/>
					</div>
				)}

				{/* Process button */}
				<button
					type="button"
					onClick={onProcess}
					disabled={!hasFile || processing}
					className="control-btn-primary flex w-full items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"
				>
					{processing ? (
						<>
							<Loader2 size={16} className="animate-spin" />
							Processing...
						</>
					) : (
						<>
							<Play size={16} />
							Process
						</>
					)}
				</button>

				{/* Progress */}
				{progress && processing && (
					<div>
						<div className="mb-1 flex justify-between text-[10px] text-(--sea-ink-soft)">
							<span>{progress.stage}</span>
							<span>{Math.round(progress.percent)}%</span>
						</div>
						<div className="h-1.5 overflow-hidden rounded-full bg-(--line)">
							<div
								className="h-full rounded-full bg-(--lagoon) transition-all duration-300"
								style={{ width: `${progress.percent}%` }}
							/>
						</div>
					</div>
				)}

				{/* Export */}
				<ExportButton
					pixels={resultPixels}
					width={resultWidth}
					height={resultHeight}
					format={exportFormat}
					quality={exportQuality}
					fileName={fileName}
					disabled={processing}
				/>

				{/* Error */}
				{error && (
					<p className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700">
						{error}
					</p>
				)}
			</div>
		</aside>
	);
}
