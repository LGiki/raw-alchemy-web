import { useCallback, useEffect, useRef } from "react";

interface Props {
	pixels: Uint8ClampedArray | null;
	width: number;
	height: number;
}

export default function ImagePreview({ pixels, width, height }: Props) {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const containerRef = useRef<HTMLDivElement>(null);

	const draw = useCallback(() => {
		const canvas = canvasRef.current;
		if (!canvas || !pixels || !width || !height) return;

		canvas.width = width;
		canvas.height = height;

		const ctx = canvas.getContext("2d");
		if (!ctx) return;

		const imageData = new ImageData(pixels, width, height);
		ctx.putImageData(imageData, 0, 0);
	}, [pixels, width, height]);

	useEffect(() => {
		draw();
	}, [draw]);

	if (!pixels) {
		return null;
	}

	return (
		<div
			ref={containerRef}
			className="flex min-h-[400px] items-center justify-center overflow-hidden rounded-2xl bg-[rgba(0,0,0,0.04)]"
		>
			<canvas
				ref={canvasRef}
				className="max-h-full max-w-full object-contain"
				style={{
					imageRendering: "auto",
				}}
			/>
		</div>
	);
}
