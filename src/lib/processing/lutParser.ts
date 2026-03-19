/**
 * Parse .cube LUT files (3D LUTs).
 */

import type { LutData } from "#/lib/types";

export function parseCubeLUT(text: string): LutData {
	let title = "Untitled";
	let size = 0;
	const domainMin = new Float32Array([0, 0, 0]);
	const domainMax = new Float32Array([1, 1, 1]);
	const dataRows: number[] = [];

	const lines = text.split("\n");

	for (const raw of lines) {
		const line = raw.trim();
		if (line === "" || line.startsWith("#")) continue;

		if (line.startsWith("TITLE")) {
			title = line.slice(5).trim().replace(/^"|"$/g, "");
			continue;
		}

		if (line.startsWith("LUT_3D_SIZE")) {
			size = Number.parseInt(line.split(/\s+/)[1], 10);
			continue;
		}

		if (line.startsWith("DOMAIN_MIN")) {
			const parts = line.split(/\s+/);
			domainMin[0] = Number.parseFloat(parts[1]);
			domainMin[1] = Number.parseFloat(parts[2]);
			domainMin[2] = Number.parseFloat(parts[3]);
			continue;
		}

		if (line.startsWith("DOMAIN_MAX")) {
			const parts = line.split(/\s+/);
			domainMax[0] = Number.parseFloat(parts[1]);
			domainMax[1] = Number.parseFloat(parts[2]);
			domainMax[2] = Number.parseFloat(parts[3]);
			continue;
		}

		// Data row: R G B
		const parts = line.split(/\s+/);
		if (parts.length >= 3) {
			const r = Number.parseFloat(parts[0]);
			const g = Number.parseFloat(parts[1]);
			const b = Number.parseFloat(parts[2]);
			if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
				dataRows.push(r, g, b);
			}
		}
	}

	if (size === 0) throw new Error("LUT_3D_SIZE not found in .cube file");

	const expectedLen = size * size * size * 3;
	if (dataRows.length !== expectedLen) {
		throw new Error(
			`Expected ${expectedLen} values but got ${dataRows.length}`,
		);
	}

	// Reshape to 4D: [size][size][size][3] stored as contiguous Float32Array
	// The .cube format stores data with B changing fastest (B, G, R order of nesting)
	// but we need R-first indexing for our tetrahedral interpolation: table[r][g][b][ch]
	const table = new Float32Array(expectedLen);
	let idx = 0;
	for (let b = 0; b < size; b++) {
		for (let g = 0; g < size; g++) {
			for (let r = 0; r < size; r++) {
				const outIdx = ((r * size + g) * size + b) * 3;
				table[outIdx] = dataRows[idx++];
				table[outIdx + 1] = dataRows[idx++];
				table[outIdx + 2] = dataRows[idx++];
			}
		}
	}

	return { title, size, domainMin, domainMax, table };
}
