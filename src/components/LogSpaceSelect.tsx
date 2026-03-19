import type { LogSpace } from "#/lib/types";
import { LOG_SPACE_OPTIONS } from "#/lib/types";

interface Props {
	value: LogSpace;
	onChange: (value: LogSpace) => void;
}

const GROUPS: { label: string; options: LogSpace[] }[] = [
	{ label: "Fujifilm", options: ["F-Log", "F-Log2"] },
	{ label: "Panasonic", options: ["V-Log"] },
	{ label: "Sony", options: ["S-Log3", "S-Log3.Cine"] },
	{ label: "Canon", options: ["Canon Log 2", "Canon Log 3"] },
	{ label: "ARRI", options: ["Arri LogC3", "Arri LogC4"] },
	{ label: "Nikon", options: ["N-Log"] },
	{ label: "Leica", options: ["L-Log"] },
	{ label: "RED", options: ["Log3G10"] },
	{ label: "DJI", options: ["D-Log"] },
];

export default function LogSpaceSelect({ value, onChange }: Props) {
	return (
		<div>
			<label
				htmlFor="log-space-select"
				className="mb-1 block text-xs font-semibold text-(--sea-ink-soft)"
			>
				Log Space
			</label>
			<select
				id="log-space-select"
				value={value}
				onChange={(e) => onChange(e.target.value as LogSpace)}
				className="control-select w-full"
			>
				{GROUPS.map((group) => (
					<optgroup key={group.label} label={group.label}>
						{group.options
							.filter((o) => LOG_SPACE_OPTIONS.includes(o))
							.map((opt) => (
								<option key={opt} value={opt}>
									{opt}
								</option>
							))}
					</optgroup>
				))}
			</select>
		</div>
	);
}
