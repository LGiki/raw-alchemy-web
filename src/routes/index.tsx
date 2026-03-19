import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/")({ component: App });

function App() {
	return (
		<main className="page-wrap px-4 pb-8 pt-14">
			<section className="island-shell rise-in relative overflow-hidden rounded-4xl px-6 py-10 sm:px-10 sm:py-14">
				<div className="pointer-events-none absolute -left-20 -top-24 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(79,184,178,0.32),transparent_66%)]" />
				<div className="pointer-events-none absolute -bottom-20 -right-20 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(47,106,74,0.18),transparent_66%)]" />
				<p className="island-kicker mb-3">
					RAW Image Processing in the Browser
				</p>
				<h1 className="display-title mb-5 max-w-3xl text-4xl leading-[1.02] font-bold tracking-tight text-(--sea-ink) sm:text-6xl">
					Raw Alchemy
				</h1>
				<p className="mb-8 max-w-2xl text-base text-(--sea-ink-soft) sm:text-lg">
					Professional RAW photo processing with cinematic log-space color
					transforms and creative LUT application — entirely client-side, no
					installs required.
				</p>
				<div className="flex flex-wrap gap-3">
					<Link
						to="/process"
						className="rounded-full border border-[rgba(50,143,151,0.3)] bg-[rgba(79,184,178,0.14)] px-5 py-2.5 text-sm font-semibold text-(--lagoon-deep) no-underline transition hover:-translate-y-0.5 hover:bg-[rgba(79,184,178,0.24)]"
					>
						Start Processing
					</Link>
					<Link
						to="/about"
						className="rounded-full border border-[rgba(23,58,64,0.2)] bg-white/50 px-5 py-2.5 text-sm font-semibold text-(--sea-ink) no-underline transition hover:-translate-y-0.5 hover:border-[rgba(23,58,64,0.35)]"
					>
						Learn More
					</Link>
				</div>
			</section>

			<section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
				{(
					[
						[
							"Client-Side RAW Decode",
							"Decode CR2, CR3, NEF, ARW, DNG and more directly in your browser via WebAssembly.",
						],
						[
							"Cinematic Log Curves",
							"13 log space encodings: F-Log, V-Log, S-Log3, ARRI LogC, Canon Log, and more.",
						],
						[
							"3D LUT Support",
							"Load .cube LUT files and apply them with high-quality tetrahedral interpolation.",
						],
						[
							"Auto Exposure",
							"Five metering strategies: average, center-weighted, highlight-safe, hybrid, and matrix.",
						],
					] as const
				).map(([title, desc], index) => (
					<article
						key={title}
						className="island-shell feature-card rise-in rounded-2xl p-5"
						style={{
							animationDelay: `${index * 90 + 80}ms`,
						}}
					>
						<h2 className="mb-2 text-base font-semibold text-(--sea-ink)">
							{title}
						</h2>
						<p className="m-0 text-sm text-(--sea-ink-soft)">{desc}</p>
					</article>
				))}
			</section>

			<section className="island-shell mt-8 rounded-2xl p-6">
				<p className="island-kicker mb-2">How It Works</p>
				<ol className="m-0 list-decimal space-y-2 pl-5 text-sm text-(--sea-ink-soft)">
					<li>Drop a RAW file from your camera onto the processing page.</li>
					<li>Choose a log color space matching your intended LUT workflow.</li>
					<li>Optionally load a .cube LUT for your creative look.</li>
					<li>
						Adjust exposure (auto metering or manual EV), then hit Process.
					</li>
					<li>Export the result as JPEG or PNG.</li>
				</ol>
			</section>
		</main>
	);
}
