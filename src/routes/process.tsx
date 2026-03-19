import { createFileRoute } from "@tanstack/react-router";
import ProcessingUI from "#/components/ProcessingUI";

export const Route = createFileRoute("/process")({
	component: ProcessPage,
	head: () => ({
		meta: [{ title: "Raw Alchemy - Process" }],
	}),
});

function ProcessPage() {
	return (
		<main className="page-wrap px-4 pb-8 pt-6">
			<div className="mb-4">
				<h1 className="display-title text-2xl font-bold text-(--sea-ink)">
					Process
				</h1>
				<p className="text-sm text-(--sea-ink-soft)">
					Drop a RAW file, configure your log space and LUT, then process.
				</p>
			</div>
			<ProcessingUI />
		</main>
	);
}
