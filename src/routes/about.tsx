import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/about")({
	component: About,
});

function About() {
	return (
		<main className="page-wrap px-4 py-12">
			<section className="island-shell rounded-2xl p-6 sm:p-8">
				<p className="island-kicker mb-2">About</p>
				<h1 className="display-title mb-3 text-4xl font-bold text-(--sea-ink) sm:text-5xl">
					Raw Alchemy
				</h1>
				<div className="max-w-3xl space-y-4 text-base leading-8 text-(--sea-ink-soft)">
					<p className="m-0">
						Raw Alchemy is a WebAssembly port of the open-source{" "}
						<a
							href="https://github.com/shenmintao/Raw-Alchemy"
							target="_blank"
							rel="noopener noreferrer"
						>
							Raw-Alchemy
						</a>{" "}
						project, bringing professional RAW image processing directly to your
						browser. No installs, no Python dependency — fully client-side.
					</p>
					<p className="m-0">
						The original desktop application uses the native libraw library for
						RAW decoding and the colour-science Python library for color space
						transforms. This web port uses{" "}
						<a
							href="https://github.com/ybouane/LibRaw-Wasm"
							target="_blank"
							rel="noopener noreferrer"
						>
							LibRaw-Wasm
						</a>{" "}
						for browser-based RAW decoding and reimplements the entire color
						science pipeline in TypeScript.
					</p>
					<p className="m-0">
						The processing pipeline includes: RAW decoding to ProPhoto RGB,
						automatic or manual exposure control with five metering strategies,
						gamut matrix conversion to 11+ camera color spaces, log curve
						encoding (F-Log, V-Log, S-Log3, ARRI LogC, Canon Log, and more), and
						3D tetrahedral LUT interpolation for creative color grading.
					</p>
				</div>
			</section>
		</main>
	);
}
