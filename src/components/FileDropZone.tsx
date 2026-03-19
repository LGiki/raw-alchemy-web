import { Upload } from "lucide-react";
import { useCallback, useState } from "react";

const RAW_EXTENSIONS = [
	".cr2",
	".cr3",
	".nef",
	".arw",
	".dng",
	".raf",
	".rw2",
	".orf",
	".pef",
	".srw",
];

const ACCEPT = RAW_EXTENSIONS.join(",");

interface Props {
	onFile: (file: File) => void;
}

export default function FileDropZone({ onFile }: Props) {
	const [dragging, setDragging] = useState(false);

	const handleDrop = useCallback(
		(e: React.DragEvent) => {
			e.preventDefault();
			setDragging(false);
			const file = e.dataTransfer.files[0];
			if (file && isRawFile(file.name)) {
				onFile(file);
			}
		},
		[onFile],
	);

	const handleChange = useCallback(
		(e: React.ChangeEvent<HTMLInputElement>) => {
			const file = e.target.files?.[0];
			if (file) onFile(file);
		},
		[onFile],
	);

	return (
		<label
			onDragOver={(e) => {
				e.preventDefault();
				setDragging(true);
			}}
			onDragLeave={() => setDragging(false)}
			onDrop={handleDrop}
			className={`flex min-h-[400px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed transition-colors ${
				dragging
					? "border-(--lagoon) bg-[rgba(79,184,178,0.08)]"
					: "border-(--line) hover:border-(--lagoon-deep) hover:bg-[rgba(79,184,178,0.04)]"
			}`}
		>
			<input
				type="file"
				accept={ACCEPT}
				onChange={handleChange}
				className="hidden"
			/>
			<Upload
				className="mb-4 text-(--sea-ink-soft)"
				size={48}
				strokeWidth={1.5}
			/>
			<p className="mb-2 text-lg font-semibold text-(--sea-ink)">
				Drop a RAW file here
			</p>
			<p className="text-sm text-(--sea-ink-soft)">or click to browse</p>
			<p className="mt-3 text-xs text-(--sea-ink-soft)">
				Supports {RAW_EXTENSIONS.map((e) => e.toUpperCase()).join(", ")}
			</p>
		</label>
	);
}

function isRawFile(name: string): boolean {
	const lower = name.toLowerCase();
	return RAW_EXTENSIONS.some((ext) => lower.endsWith(ext));
}
