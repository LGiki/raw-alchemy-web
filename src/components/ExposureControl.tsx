import type { MeteringMode } from "#/lib/types";
import { METERING_MODE_OPTIONS } from "#/lib/types";

interface Props {
	mode: "auto" | "manual";
	onModeChange: (mode: "auto" | "manual") => void;
	meteringMode: MeteringMode;
	onMeteringChange: (mode: MeteringMode) => void;
	manualEV: number;
	onEVChange: (ev: number) => void;
}

export default function ExposureControl({
	mode,
	onModeChange,
	meteringMode,
	onMeteringChange,
	manualEV,
	onEVChange,
}: Props) {
	return (
		<div className="space-y-3">
			<div>
				<span className="mb-1 block text-xs font-semibold text-(--sea-ink-soft)">
					Exposure
				</span>
				<div className="flex gap-1">
					<button
						type="button"
						onClick={() => onModeChange("auto")}
						className={`control-btn flex-1 ${mode === "auto" ? "control-btn-active" : ""}`}
					>
						Auto
					</button>
					<button
						type="button"
						onClick={() => onModeChange("manual")}
						className={`control-btn flex-1 ${mode === "manual" ? "control-btn-active" : ""}`}
					>
						Manual
					</button>
				</div>
			</div>

			{mode === "auto" ? (
				<div>
					<label
						htmlFor="metering-select"
						className="mb-1 block text-xs font-semibold text-(--sea-ink-soft)"
					>
						Metering Mode
					</label>
					<select
						id="metering-select"
						value={meteringMode}
						onChange={(e) => onMeteringChange(e.target.value as MeteringMode)}
						className="control-select w-full"
					>
						{METERING_MODE_OPTIONS.map((opt) => (
							<option key={opt.value} value={opt.value}>
								{opt.label}
							</option>
						))}
					</select>
				</div>
			) : (
				<div>
					<label
						htmlFor="ev-slider"
						className="mb-1 block text-xs font-semibold text-(--sea-ink-soft)"
					>
						EV: {manualEV > 0 ? `+${manualEV.toFixed(1)}` : manualEV.toFixed(1)}
					</label>
					<input
						id="ev-slider"
						type="range"
						min={-5}
						max={5}
						step={0.1}
						value={manualEV}
						onChange={(e) => onEVChange(Number.parseFloat(e.target.value))}
						className="w-full accent-(--lagoon)"
					/>
					<div className="mt-1 flex justify-between text-[10px] text-(--sea-ink-soft)">
						<span>-5</span>
						<span>0</span>
						<span>+5</span>
					</div>
				</div>
			)}
		</div>
	);
}
