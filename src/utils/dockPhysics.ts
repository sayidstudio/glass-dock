/**
 * Pure macOS Dock magnification wave & layout geometry calculations.
 */

export interface DockLayoutMetrics {
  baseIconSize: number;
  iconGap: number;
  paddingX: number;
  paddingY: number;
  separatorWidth: number;
  separatorGap: number;
}

export const TAHOE_DOCK_METRICS: DockLayoutMetrics = {
  baseIconSize: 48,
  iconGap: 16,
  paddingX: 19,
  paddingY: 17,
  separatorWidth: 1,
  separatorGap: 21,
};

/**
 * Computes smooth parabolic/cosine magnification scale for an icon at horizontal distance `dist`
 * from the cursor, matching macOS Dock magnification feel.
 */
export function computeIconMagnification(
  distFromCursor: number | null,
  magnificationStrength: number,
  influenceRadius = 155,
): { scale: number; liftY: number } {
  if (distFromCursor === null || magnificationStrength <= 0.001) {
    return { scale: 1, liftY: 0 };
  }
  const absDist = Math.abs(distFromCursor);
  if (absDist >= influenceRadius) {
    return { scale: 1, liftY: 0 };
  }
  // Smooth raised-cosine bell curve: 1 at dist=0, 0 at dist=influenceRadius
  const wave = 0.5 * (1 + Math.cos((Math.PI * absDist) / influenceRadius));
  const smoothWave = Math.pow(wave, 1.35);
  const maxExtraScale = 0.52 * Math.min(1, Math.max(0, magnificationStrength));
  const scale = 1 + maxExtraScale * smoothWave;
  const liftY = -12 * Math.min(1, Math.max(0, magnificationStrength)) * smoothWave;
  return { scale, liftY };
}

/**
 * Computes exact rendered positions and sizes of every dock slot (apps + separator + trash)
 * plus total capsule width and height.
 */
export function computeDockSlots(
  appCount: number,
  cursorLocalX: number | null,
  magnificationStrength: number,
  metrics: DockLayoutMetrics = TAHOE_DOCK_METRICS,
): {
  totalWidth: number;
  totalHeight: number;
  appSlots: Array<{ index: number; size: number; centerX: number; scale: number; liftY: number }>;
  separatorX: number;
  trashSlot: { size: number; centerX: number; scale: number; liftY: number };
} {
  // First pass: estimate base centers to evaluate distance to cursor
  const baseCenters: number[] = [];
  let cursor = metrics.paddingX;
  for (let i = 0; i < appCount; i++) {
    baseCenters.push(cursor + metrics.baseIconSize * 0.5);
    cursor += metrics.baseIconSize + (i < appCount - 1 ? metrics.iconGap : 0);
  }
  const baseSepX = cursor + metrics.separatorGap;
  const baseTrashCenter = baseSepX + metrics.separatorWidth + metrics.separatorGap + metrics.baseIconSize * 0.5;

  // Second pass: compute magnified sizes and pack seamlessly
  const appSlots: Array<{ index: number; size: number; centerX: number; scale: number; liftY: number }> = [];
  let x = metrics.paddingX;

  for (let i = 0; i < appCount; i++) {
    const dist = cursorLocalX === null ? null : cursorLocalX - baseCenters[i];
    const { scale, liftY } = computeIconMagnification(dist, magnificationStrength);
    const size = metrics.baseIconSize * scale;
    appSlots.push({
      index: i,
      size,
      centerX: x + size * 0.5,
      scale,
      liftY,
    });
    x += size + (i < appCount - 1 ? metrics.iconGap : 0);
  }

  const separatorX = x + metrics.separatorGap;
  x = separatorX + metrics.separatorWidth + metrics.separatorGap;

  const trashDist = cursorLocalX === null ? null : cursorLocalX - baseTrashCenter;
  const trashMag = computeIconMagnification(trashDist, magnificationStrength);
  const trashSize = metrics.baseIconSize * trashMag.scale;
  const trashSlot = {
    size: trashSize,
    centerX: x + trashSize * 0.5,
    scale: trashMag.scale,
    liftY: trashMag.liftY,
  };

  const totalWidth = x + trashSize + metrics.paddingX;
  const totalHeight = metrics.baseIconSize + metrics.paddingY * 2;

  return {
    totalWidth,
    totalHeight,
    appSlots,
    separatorX,
    trashSlot,
  };
}
