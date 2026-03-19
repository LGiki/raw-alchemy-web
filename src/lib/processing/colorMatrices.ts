/**
 * Gamut conversion matrices: ProPhoto RGB -> target gamut.
 * Computed from chromaticity primaries via RGB->XYZ->CAT(Bradford)->XYZ->RGB.
 */

// --- 3x3 matrix helpers (row-major Float64Array[9]) ---

function mat3Mul(a: Float64Array, b: Float64Array): Float64Array {
	const r = new Float64Array(9);
	for (let i = 0; i < 3; i++) {
		for (let j = 0; j < 3; j++) {
			r[i * 3 + j] =
				a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j];
		}
	}
	return r;
}

function mat3Inv(m: Float64Array): Float64Array {
	const [a, b, c, d, e, f, g, h, k] = m;
	const det = a * (e * k - f * h) - b * (d * k - f * g) + c * (d * h - e * g);
	if (Math.abs(det) < 1e-15) throw new Error("Singular matrix");
	const inv = 1 / det;
	return new Float64Array([
		(e * k - f * h) * inv,
		(c * h - b * k) * inv,
		(b * f - c * e) * inv,
		(f * g - d * k) * inv,
		(a * k - c * g) * inv,
		(c * d - a * f) * inv,
		(d * h - e * g) * inv,
		(b * g - a * h) * inv,
		(a * e - b * d) * inv,
	]);
}

function mat3MulVec(m: Float64Array, v: Float64Array): Float64Array {
	return new Float64Array([
		m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
		m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
		m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
	]);
}

function mat3Diag(v: Float64Array): Float64Array {
	return new Float64Array([v[0], 0, 0, 0, v[1], 0, 0, 0, v[2]]);
}

// --- Whitepoints (CIE xy) ---
const D50: [number, number] = [0.34567, 0.3585];
const D65: [number, number] = [0.3127, 0.329];

function xyToXYZ(x: number, y: number): Float64Array {
	return new Float64Array([x / y, 1.0, (1 - x - y) / y]);
}

// --- Bradford chromatic adaptation ---
const BRADFORD = new Float64Array([
	0.8951, 0.2664, -0.1614, -0.7502, 1.7135, 0.0367, 0.0389, -0.0685, 1.0296,
]);
const BRADFORD_INV = mat3Inv(BRADFORD);

function bradfordCAT(
	srcWP: [number, number],
	dstWP: [number, number],
): Float64Array {
	const srcXYZ = xyToXYZ(srcWP[0], srcWP[1]);
	const dstXYZ = xyToXYZ(dstWP[0], dstWP[1]);
	const srcCone = mat3MulVec(BRADFORD, srcXYZ);
	const dstCone = mat3MulVec(BRADFORD, dstXYZ);
	const scale = new Float64Array([
		dstCone[0] / srcCone[0],
		dstCone[1] / srcCone[1],
		dstCone[2] / srcCone[2],
	]);
	return mat3Mul(BRADFORD_INV, mat3Mul(mat3Diag(scale), BRADFORD));
}

// --- RGB-to-XYZ from primaries ---
interface Primaries {
	r: [number, number];
	g: [number, number];
	b: [number, number];
	wp: [number, number];
}

function primariesToRGBtoXYZ(p: Primaries): Float64Array {
	const Xr = p.r[0] / p.r[1],
		Yr = 1,
		Zr = (1 - p.r[0] - p.r[1]) / p.r[1];
	const Xg = p.g[0] / p.g[1],
		Yg = 1,
		Zg = (1 - p.g[0] - p.g[1]) / p.g[1];
	const Xb = p.b[0] / p.b[1],
		Yb = 1,
		Zb = (1 - p.b[0] - p.b[1]) / p.b[1];
	const P = new Float64Array([Xr, Xg, Xb, Yr, Yg, Yb, Zr, Zg, Zb]);
	const W = xyToXYZ(p.wp[0], p.wp[1]);
	const S = mat3MulVec(mat3Inv(P), W);
	return mat3Mul(P, mat3Diag(S));
}

// --- Color space definitions ---
const SRGB: Primaries = {
	r: [0.64, 0.33],
	g: [0.3, 0.6],
	b: [0.15, 0.06],
	wp: D65,
};

const PROPHOTO: Primaries = {
	r: [0.7347, 0.2653],
	g: [0.1596, 0.8404],
	b: [0.0366, 0.0001],
	wp: D50,
};

const GAMUT_DEFS: Record<string, Primaries> = {
	"F-Gamut": {
		r: [0.708, 0.292],
		g: [0.17, 0.797],
		b: [0.131, 0.046],
		wp: D65,
	},
	"V-Gamut": {
		r: [0.73, 0.28],
		g: [0.165, 0.84],
		b: [0.1, -0.03],
		wp: D65,
	},
	"S-Gamut3": {
		r: [0.73, 0.28],
		g: [0.14, 0.855],
		b: [0.1, -0.05],
		wp: D65,
	},
	"S-Gamut3.Cine": {
		r: [0.766, 0.275],
		g: [0.225, 0.8],
		b: [0.089, -0.087],
		wp: D65,
	},
	"N-Gamut": {
		r: [0.708, 0.292],
		g: [0.17, 0.797],
		b: [0.131, 0.046],
		wp: D65,
	},
	"BT.2020": {
		r: [0.708, 0.292],
		g: [0.17, 0.797],
		b: [0.131, 0.046],
		wp: D65,
	},
	"Cinema Gamut": {
		r: [0.74, 0.27],
		g: [0.17, 1.14],
		b: [0.08, -0.1],
		wp: D65,
	},
	"ARRI Wide Gamut 3": {
		r: [0.684, 0.313],
		g: [0.221, 0.848],
		b: [0.0861, -0.102],
		wp: D65,
	},
	"ARRI Wide Gamut 4": {
		r: [0.7347, 0.2653],
		g: [0.1424, 0.8576],
		b: [0.0991, -0.0308],
		wp: D65,
	},
	REDWideGamutRGB: {
		r: [0.780308, 0.304253],
		g: [0.121595, 1.493994],
		b: [0.095612, -0.084589],
		wp: D65,
	},
	"DJI D-Gamut": {
		r: [0.71, 0.31],
		g: [0.21, 0.88],
		b: [0.09, -0.08],
		wp: D65,
	},
};

// Compute ProPhoto RGB -> target gamut matrix
function computeConversionMatrix(targetName: string): Float64Array {
	const target = GAMUT_DEFS[targetName];
	if (!target) throw new Error(`Unknown gamut: ${targetName}`);

	const srcRGBtoXYZ = primariesToRGBtoXYZ(PROPHOTO);
	const dstRGBtoXYZ = primariesToRGBtoXYZ(target);
	const dstXYZtoRGB = mat3Inv(dstRGBtoXYZ);

	const cat = bradfordCAT(PROPHOTO.wp, target.wp);
	return mat3Mul(dstXYZtoRGB, mat3Mul(cat, srcRGBtoXYZ));
}

// Pre-computed conversion matrices (computed once at module load)
const matrixCache = new Map<string, Float64Array>();

export function getGamutMatrix(gamutName: string): Float64Array {
	let m = matrixCache.get(gamutName);
	if (!m) {
		m = computeConversionMatrix(gamutName);
		matrixCache.set(gamutName, m);
	}
	return m;
}

/**
 * Apply 3x3 matrix transform to RGB pixels in-place.
 * pixels is Float32Array of interleaved RGB (length = width*height*3).
 * matrix is Float64Array[9] in row-major order.
 */
export function applyMatrixInPlace(
	pixels: Float32Array,
	matrix: Float64Array,
): void {
	const m00 = matrix[0],
		m01 = matrix[1],
		m02 = matrix[2];
	const m10 = matrix[3],
		m11 = matrix[4],
		m12 = matrix[5];
	const m20 = matrix[6],
		m21 = matrix[7],
		m22 = matrix[8];

	for (let i = 0; i < pixels.length; i += 3) {
		const r = pixels[i];
		const g = pixels[i + 1];
		const b = pixels[i + 2];
		pixels[i] = r * m00 + g * m01 + b * m02;
		pixels[i + 1] = r * m10 + g * m11 + b * m12;
		pixels[i + 2] = r * m20 + g * m21 + b * m22;
	}
}

/**
 * Get luminance coefficients for ProPhoto RGB (second row of RGB-to-XYZ matrix).
 */
export function getProPhotoLuminanceCoeffs(): Float64Array {
	const m = primariesToRGBtoXYZ(PROPHOTO);
	return new Float64Array([m[3], m[4], m[5]]);
}

// --- sRGB → ProPhoto matrix (for when libraw outputs sRGB) ---
let srgbToProPhotoCache: Float64Array | null = null;

/**
 * Get the sRGB linear → ProPhoto linear conversion matrix.
 */
export function getSRGBToProPhotoMatrix(): Float64Array {
	if (!srgbToProPhotoCache) {
		const srcRGBtoXYZ = primariesToRGBtoXYZ(SRGB);
		const dstRGBtoXYZ = primariesToRGBtoXYZ(PROPHOTO);
		const dstXYZtoRGB = mat3Inv(dstRGBtoXYZ);
		const cat = bradfordCAT(SRGB.wp, PROPHOTO.wp);
		srgbToProPhotoCache = mat3Mul(dstXYZtoRGB, mat3Mul(cat, srcRGBtoXYZ));
	}
	return srgbToProPhotoCache;
}
