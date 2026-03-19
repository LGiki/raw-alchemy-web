import { useCallback } from "react";
import { parseCubeLUT } from "#/lib/processing/lutParser";
import type { LutData } from "#/lib/types";

interface Props {
	lutData: LutData | null;
	onLoad: (lut: LutData | null) => void;
	onError: (msg: string) => void;
}

export default function LutLoader({ lutData, onLoad, onError }: Props) {
	const handleFile = useCallback(
		async (e: React.ChangeEvent<HTMLInputElement>) => {
			const file = e.target.files?.[0];
			if (!file) return;

			try {
				const text = await file.text();
				const lut = parseCubeLUT(text);
				onLoad(lut);
			} catch (err) {
				onError(
					err instanceof Error ? err.message : "Failed to parse .cube file",
				);
				onLoad(null);
			}
		},
		[onLoad, onError],
	);

	return (
		<div>
			<span className="mb-1 block text-xs font-semibold text-(--sea-ink-soft)">
				LUT File (.cube)
			</span>
			<div className="flex items-center gap-2">
				<label className="control-btn flex-1 cursor-pointer text-center">
					{lutData ? lutData.title : "Choose LUT"}
					<input
						type="file"
						accept=".cube"
						onChange={handleFile}
						className="hidden"
					/>
				</label>
				{lutData && (
					<button
						type="button"
						onClick={() => onLoad(null)}
						className="control-btn px-2 text-xs"
					>
						Clear
					</button>
				)}
			</div>
			{lutData && (
				<p className="mt-1 text-[10px] text-(--sea-ink-soft)">
					{lutData.size}x{lutData.size}x{lutData.size} 3D LUT
				</p>
			)}
		</div>
	);
}
