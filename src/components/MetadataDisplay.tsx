import type { ImageMetadata } from "#/lib/types";

interface Props {
	metadata: ImageMetadata | null;
}

function formatFileSize(bytes: number): string {
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
	return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatShutter(shutter: number): string {
	if (shutter >= 1) return `${shutter}s`;
	return `1/${Math.round(1 / shutter)}s`;
}

export default function MetadataDisplay({ metadata }: Props) {
	if (!metadata) return null;

	const items: [string, string][] = [
		["Camera", `${metadata.make} ${metadata.model}`],
		["Dimensions", `${metadata.width} x ${metadata.height}`],
		["File", `${metadata.fileName} (${formatFileSize(metadata.fileSize)})`],
	];

	if (metadata.iso) items.push(["ISO", String(metadata.iso)]);
	if (metadata.shutter)
		items.push(["Shutter", formatShutter(metadata.shutter)]);
	if (metadata.aperture) items.push(["Aperture", `f/${metadata.aperture}`]);
	if (metadata.focalLength)
		items.push(["Focal Length", `${metadata.focalLength}mm`]);

	return (
		<div className="flex flex-wrap gap-x-5 gap-y-1 rounded-xl border border-(--line) bg-(--surface) px-4 py-2.5 text-xs">
			{items.map(([label, value]) => (
				<span key={label}>
					<span className="font-semibold text-(--sea-ink-soft)">
						{label}:
					</span>{" "}
					<span className="text-(--sea-ink)">{value}</span>
				</span>
			))}
		</div>
	);
}
