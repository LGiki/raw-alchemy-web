import { Download } from "lucide-react";
import { useCallback, useRef } from "react";

interface Props {
	pixels: Uint8ClampedArray | null;
	width: number;
	height: number;
	format: "jpeg" | "png";
	quality: number;
	fileName: string;
	disabled?: boolean;
}

export default function ExportButton({
	pixels,
	width,
	height,
	format,
	quality,
	fileName,
	disabled,
}: Props) {
	const canvasRef = useRef<HTMLCanvasElement | null>(null);

	const handleExport = useCallback(() => {
		if (!pixels || !width || !height) return;

		// Create offscreen canvas
		let canvas = canvasRef.current;
		if (!canvas) {
			canvas = document.createElement("canvas");
			canvasRef.current = canvas;
		}
		canvas.width = width;
		canvas.height = height;

		const ctx = canvas.getContext("2d");
		if (!ctx) return;

		const imageData = new ImageData(pixels, width, height);
		ctx.putImageData(imageData, 0, 0);

		const mimeType = format === "png" ? "image/png" : "image/jpeg";
		const ext = format === "png" ? "png" : "jpg";
		const baseName = fileName.replace(/\.[^.]+$/, "");

		canvas.toBlob(
			(blob) => {
				if (!blob) return;
				const url = URL.createObjectURL(blob);
				const a = document.createElement("a");
				a.href = url;
				a.download = `${baseName}_processed.${ext}`;
				a.click();
				URL.revokeObjectURL(url);
			},
			mimeType,
			quality / 100,
		);
	}, [pixels, width, height, format, quality, fileName]);

	return (
		<button
			type="button"
			onClick={handleExport}
			disabled={disabled || !pixels}
			className="control-btn-primary flex w-full items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"
		>
			<Download size={16} />
			Export {format.toUpperCase()}
		</button>
	);
}
