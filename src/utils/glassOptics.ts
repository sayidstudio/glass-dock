/**
 * Pure optical physics and geometry mathematics for the macOS Tahoe Liquid Glass Dock.
 * Shared between TypeScript logic/tests and synchronized with the WebGL2 GLSL shader.
 */

export interface GlassOpticsConfig {
  /** Refractive index of the glass medium (macOS Tahoe optical glass ≈ 1.52) */
  ior: number;
  /** Width of the curved meniscus bevel in CSS pixels */
  bevelWidth: number;
  /** Virtual optical thickness / refraction displacement depth in CSS pixels */
  refractionDepth: number;
  /** Curvature exponent for the squircle meniscus profile (higher = sharper rim bend) */
  bevelPower: number;
  /** Cauchy chromatic dispersion strength across R/G/B channels */
  dispersion: number;
  /** Optical Gaussian blur radius in CSS pixels (kept light & crystalline like Tahoe) */
  blurRadius: number;
  /** Specular Fresnel rim highlight intensity */
  specularIntensity: number;
  /** Color vibrancy/saturation multiplier of refracted background */
  saturation: number;
  /** Subtle neutral-cool glass tint opacity (0..0.35) */
  tintOpacity: number;
  /** Corner radius of the dock capsule in CSS pixels */
  cornerRadius: number;
  /** Hover magnification strength (0..1) */
  magnification: number;
}

export const TAHOE_EXACT_OPTICS: GlassOpticsConfig = {
  ior: 1.54,
  bevelWidth: 16,
  refractionDepth: 42,
  bevelPower: 2.15,
  dispersion: 0.022,
  blurRadius: 4.8,
  specularIntensity: 1.0,
  saturation: 1.28,
  tintOpacity: 0.075,
  cornerRadius: 31,
  magnification: 0.42,
};

export const OPTICS_BOUNDS: Record<keyof GlassOpticsConfig, [number, number]> = {
  ior: [1.05, 2.2],
  bevelWidth: [6, 38],
  refractionDepth: [0, 56],
  bevelPower: [1.3, 4.5],
  dispersion: [0, 0.16],
  blurRadius: [0, 14],
  specularIntensity: [0, 2.0],
  saturation: [0.8, 1.8],
  tintOpacity: [0, 0.35],
  cornerRadius: [14, 42],
  magnification: [0, 1],
};

export function clampOpticsConfig(input: Partial<GlassOpticsConfig>): GlassOpticsConfig {
  const merged: GlassOpticsConfig = { ...TAHOE_EXACT_OPTICS, ...input };
  const result = { ...merged };
  (Object.keys(OPTICS_BOUNDS) as Array<keyof GlassOpticsConfig>).forEach((key) => {
    const [min, max] = OPTICS_BOUNDS[key];
    const value = merged[key];
    result[key] = Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : TAHOE_EXACT_OPTICS[key];
  });
  return result;
}

/**
 * Signed distance field for a continuous rounded rectangle (macOS capsule squircle).
 * Negative inside the shape, 0 on the boundary, positive outside.
 */
export function roundedBoxSDF(
  px: number,
  py: number,
  halfW: number,
  halfH: number,
  radius: number,
): number {
  const r = Math.min(radius, Math.min(halfW, halfH));
  const qx = Math.abs(px) - (halfW - r);
  const qy = Math.abs(py) - (halfH - r);
  const outDist = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const inDist = Math.min(Math.max(qx, qy), 0);
  return outDist + inDist - r;
}

/**
 * Normalized outward gradient of the rounded box SDF at (px, py).
 */
export function roundedBoxGradient(
  px: number,
  py: number,
  halfW: number,
  halfH: number,
  radius: number,
): { gx: number; gy: number } {
  const eps = 0.5;
  const dx =
    roundedBoxSDF(px + eps, py, halfW, halfH, radius) -
    roundedBoxSDF(px - eps, py, halfW, halfH, radius);
  const dy =
    roundedBoxSDF(px, py + eps, halfW, halfH, radius) -
    roundedBoxSDF(px, py - eps, halfW, halfH, radius);
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) {
    return { gx: 0, gy: 0 };
  }
  return { gx: dx / len, gy: dy / len };
}

/**
 * Computes the plano-convex meniscus bezel slope & 3D surface normal at an inward distance `edgeDist`.
 * - At edgeDist = 0 (outer rim): steep outward-tilting normal (strong refraction & Fresnel).
 * - At edgeDist >= bevelWidth (center plateau): normal approaches (0, 0, 1).
 */
export function computeBevelNormal(
  edgeDist: number,
  gx: number,
  gy: number,
  bevelWidth: number,
  bevelPower: number,
): { nx: number; ny: number; nz: number; bevelFactor: number } {
  if (edgeDist <= 0) {
    return { nx: gx * 0.94, ny: gy * 0.94, nz: Math.sqrt(1 - 0.94 * 0.94), bevelFactor: 1 };
  }
  const safeBevel = Math.max(bevelWidth, 1);
  const t = Math.min(1, Math.max(0, edgeDist / safeBevel));
  // Smooth dome curvature: derivative of h(t) = (1 - (1 - t)^p)^(1/p)
  const oneMinusT = Math.max(0, 1 - t);
  const domeDecay = Math.pow(oneMinusT, Math.max(1.1, bevelPower - 0.5));
  // Gentle center meniscus curvature (~4% slope) so the whole bar feels subtly optical
  const slopeMag = Math.min(0.92, domeDecay * 0.88 + (1 - t) * 0.04);
  const nx = gx * slopeMag;
  const ny = gy * slopeMag;
  const nz = Math.sqrt(Math.max(0.04, 1 - nx * nx - ny * ny));
  return { nx, ny, nz, bevelFactor: domeDecay };
}

/**
 * Snell's Law refraction displacement (in CSS pixels on the background plane)
 * for an orthogonal viewing ray I = (0, 0, -1) entering glass of index `ior`.
 */
export function computeSnellDisplacement(
  nx: number,
  ny: number,
  nz: number,
  ior: number,
  refractionDepth: number,
): { dx: number; dy: number } {
  const eta = 1 / Math.max(1.01, ior);
  const cosI = Math.min(1, Math.max(0.05, nz));
  const sinT2 = eta * eta * Math.max(0, 1 - cosI * cosI);
  const cosT = Math.sqrt(Math.max(0.01, 1 - sinT2));
  // Refracted ray R = eta * I + (eta * cosI - cosT) * N, with I = (0, 0, -1)
  const factor = eta * cosI - cosT; // negative when ior > 1 => bends inward (-N.xy)
  const rx = factor * nx;
  const ry = factor * ny;
  const rz = -eta + factor * nz;
  const invZ = refractionDepth / Math.max(0.25, Math.abs(rz));
  return {
    dx: rx * invZ || 0,
    dy: ry * invZ || 0,
  };
}

/**
 * Computes R, G, B refraction displacements using Cauchy chromatic dispersion.
 */
export function computeChromaticDisplacements(
  nx: number,
  ny: number,
  nz: number,
  ior: number,
  refractionDepth: number,
  dispersion: number,
): {
  r: { dx: number; dy: number };
  g: { dx: number; dy: number };
  b: { dx: number; dy: number };
} {
  const iorR = Math.max(1.02, ior - dispersion * 1.15);
  const iorG = Math.max(1.02, ior);
  const iorB = Math.max(1.02, ior + dispersion * 1.35);
  return {
    r: computeSnellDisplacement(nx, ny, nz, iorR, refractionDepth),
    g: computeSnellDisplacement(nx, ny, nz, iorG, refractionDepth),
    b: computeSnellDisplacement(nx, ny, nz, iorB, refractionDepth),
  };
}

/**
 * Schlick Fresnel approximation for glass-air specular reflection.
 */
export function schlickFresnel(cosTheta: number, ior: number): number {
  const r0Raw = (1 - ior) / (1 + ior);
  const r0 = r0Raw * r0Raw;
  const clamped = Math.min(1, Math.max(0, 1 - cosTheta));
  return r0 + (1 - r0) * Math.pow(clamped, 5);
}

/**
 * Computes the optimal backing-store pixel density for zooming into the dock without blur,
 * scaling smoothly with browser zoom (DPR), pinch-zoom (visualViewport.scale), and Close-Up mode
 * while safely staying within the GPU's maximum texture dimension.
 */
export function computeAdaptiveBackingDpr(
  devicePixelRatio: number,
  visualViewportScale: number,
  uiZoomScale: number,
  cssWidth: number,
  cssHeight: number,
  maxBackingDimension = 4096,
  maxDpr = 6,
): number {
  const safeDpr = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1;
  const safeVisual =
    Number.isFinite(visualViewportScale) && visualViewportScale > 0 ? visualViewportScale : 1;
  const safeUi = Number.isFinite(uiZoomScale) && uiZoomScale > 0 ? uiZoomScale : 1;
  const desired = Math.min(maxDpr, Math.max(1, safeDpr * safeVisual * safeUi));

  const safeW = Math.max(1, cssWidth);
  const safeH = Math.max(1, cssHeight);
  const maxByWidth = maxBackingDimension / safeW;
  const maxByHeight = maxBackingDimension / safeH;

  return Math.max(1, Math.min(desired, maxByWidth, maxByHeight));
}

