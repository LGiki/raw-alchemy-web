/**
 * 3D tetrahedral LUT interpolation.
 * Ported from the Numba-accelerated apply_lut_inplace in Raw-Alchemy.
 */

import type { LutData } from "#/lib/types";

/**
 * Apply a 3D LUT to pixels in-place using tetrahedral interpolation.
 * pixels: Float32Array of interleaved RGB (length = w*h*3)
 * lut: parsed LutData with table indexed as [r][g][b][channel]
 */
export function applyLutInPlace(pixels: Float32Array, lut: LutData): void {
	const { size, domainMin, domainMax, table } = lut;
	const sizeM1 = size - 1;
	const sizeF = sizeM1;

	const scaleR = sizeM1 / (domainMax[0] - domainMin[0]);
	const scaleG = sizeM1 / (domainMax[1] - domainMin[1]);
	const scaleB = sizeM1 / (domainMax[2] - domainMin[2]);

	const minR = domainMin[0];
	const minG = domainMin[1];
	const minB = domainMin[2];

	const s3 = size * 3; // stride for one B step
	const sg3 = size * s3; // stride for one G step

	for (let i = 0; i < pixels.length; i += 3) {
		// Normalize to LUT coordinates
		let idxR = (pixels[i] - minR) * scaleR;
		let idxG = (pixels[i + 1] - minG) * scaleG;
		let idxB = (pixels[i + 2] - minB) * scaleB;

		// Clamp
		if (idxR < 0) idxR = 0;
		else if (idxR > sizeF) idxR = sizeF;
		if (idxG < 0) idxG = 0;
		else if (idxG > sizeF) idxG = sizeF;
		if (idxB < 0) idxB = 0;
		else if (idxB > sizeF) idxB = sizeF;

		// Integer coords and deltas
		let x0 = idxR | 0;
		let y0 = idxG | 0;
		let z0 = idxB | 0;
		if (x0 >= sizeM1) x0 = sizeM1 - 1;
		if (y0 >= sizeM1) y0 = sizeM1 - 1;
		if (z0 >= sizeM1) z0 = sizeM1 - 1;
		if (x0 < 0) x0 = 0;
		if (y0 < 0) y0 = 0;
		if (z0 < 0) z0 = 0;

		const dx = idxR - x0;
		const dy = idxG - y0;
		const dz = idxB - z0;

		// Base offset for (x0, y0, z0)
		const base = (x0 * sg3 + y0 * s3 + z0 * 3) | 0;
		// Offsets
		const offX = sg3; // step in R dimension
		const offY = s3; // step in G dimension
		const offZ = 3; // step in B dimension

		let cr: number, cg: number, cb: number;

		// 6-case tetrahedral interpolation
		if (dx >= dy) {
			if (dy >= dz) {
				// Case 1: dx >= dy >= dz
				const w0 = 1 - dx;
				const w1 = dx - dy;
				const w2 = dy - dz;
				const p0 = base;
				const p1 = base + offX;
				const p2 = base + offX + offY;
				const p3 = base + offX + offY + offZ;
				cr = table[p0] * w0 + table[p1] * w1 + table[p2] * w2 + table[p3] * dz;
				cg =
					table[p0 + 1] * w0 +
					table[p1 + 1] * w1 +
					table[p2 + 1] * w2 +
					table[p3 + 1] * dz;
				cb =
					table[p0 + 2] * w0 +
					table[p1 + 2] * w1 +
					table[p2 + 2] * w2 +
					table[p3 + 2] * dz;
			} else if (dx >= dz) {
				// Case 2: dx >= dz > dy
				const w0 = 1 - dx;
				const w1 = dx - dz;
				const w2 = dz - dy;
				const p0 = base;
				const p1 = base + offX;
				const p2 = base + offX + offZ;
				const p3 = base + offX + offY + offZ;
				cr = table[p0] * w0 + table[p1] * w1 + table[p2] * w2 + table[p3] * dy;
				cg =
					table[p0 + 1] * w0 +
					table[p1 + 1] * w1 +
					table[p2 + 1] * w2 +
					table[p3 + 1] * dy;
				cb =
					table[p0 + 2] * w0 +
					table[p1 + 2] * w1 +
					table[p2 + 2] * w2 +
					table[p3 + 2] * dy;
			} else {
				// Case 3: dz > dx >= dy
				const w0 = 1 - dz;
				const w1 = dz - dx;
				const w2 = dx - dy;
				const p0 = base;
				const p1 = base + offZ;
				const p2 = base + offX + offZ;
				const p3 = base + offX + offY + offZ;
				cr = table[p0] * w0 + table[p1] * w1 + table[p2] * w2 + table[p3] * dy;
				cg =
					table[p0 + 1] * w0 +
					table[p1 + 1] * w1 +
					table[p2 + 1] * w2 +
					table[p3 + 1] * dy;
				cb =
					table[p0 + 2] * w0 +
					table[p1 + 2] * w1 +
					table[p2 + 2] * w2 +
					table[p3 + 2] * dy;
			}
		} else {
			// dy > dx
			if (dz >= dy) {
				// Case 6: dz >= dy > dx
				const w0 = 1 - dz;
				const w1 = dz - dy;
				const w2 = dy - dx;
				const p0 = base;
				const p1 = base + offZ;
				const p2 = base + offY + offZ;
				const p3 = base + offX + offY + offZ;
				cr = table[p0] * w0 + table[p1] * w1 + table[p2] * w2 + table[p3] * dx;
				cg =
					table[p0 + 1] * w0 +
					table[p1 + 1] * w1 +
					table[p2 + 1] * w2 +
					table[p3 + 1] * dx;
				cb =
					table[p0 + 2] * w0 +
					table[p1 + 2] * w1 +
					table[p2 + 2] * w2 +
					table[p3 + 2] * dx;
			} else if (dz >= dx) {
				// Case 5: dy >= dz >= dx
				const w0 = 1 - dy;
				const w1 = dy - dz;
				const w2 = dz - dx;
				const p0 = base;
				const p1 = base + offY;
				const p2 = base + offY + offZ;
				const p3 = base + offX + offY + offZ;
				cr = table[p0] * w0 + table[p1] * w1 + table[p2] * w2 + table[p3] * dx;
				cg =
					table[p0 + 1] * w0 +
					table[p1 + 1] * w1 +
					table[p2 + 1] * w2 +
					table[p3 + 1] * dx;
				cb =
					table[p0 + 2] * w0 +
					table[p1 + 2] * w1 +
					table[p2 + 2] * w2 +
					table[p3 + 2] * dx;
			} else {
				// Case 4: dy > dx >= dz
				const w0 = 1 - dy;
				const w1 = dy - dx;
				const w2 = dx - dz;
				const p0 = base;
				const p1 = base + offY;
				const p2 = base + offX + offY;
				const p3 = base + offX + offY + offZ;
				cr = table[p0] * w0 + table[p1] * w1 + table[p2] * w2 + table[p3] * dz;
				cg =
					table[p0 + 1] * w0 +
					table[p1 + 1] * w1 +
					table[p2 + 1] * w2 +
					table[p3 + 1] * dz;
				cb =
					table[p0 + 2] * w0 +
					table[p1 + 2] * w1 +
					table[p2 + 2] * w2 +
					table[p3 + 2] * dz;
			}
		}

		pixels[i] = cr;
		pixels[i + 1] = cg;
		pixels[i + 2] = cb;
	}
}
