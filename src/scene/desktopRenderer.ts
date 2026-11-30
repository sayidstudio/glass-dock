/**
 * High-DPI Retina 2D Canvas renderer for the interactive macOS Tahoe desktop scene.
 * Reconstructs the exact illustrated snowy twilight mountain wallpaper, yellow tracked
 * snowplow tractor, dark Finder sidebar window, and dark Spotify "White Christmas" window
 * from the 6 reference screenshots, plus additional optical test scenes.
 */

export const REAL_WALLPAPER_URL = '/assets/aistudio/image_3e9ca8d9.png';

export type ScenePresetId =
  | 'tractor-pass'
  | 'finder-spotify'
  | 'clean-wallpaper'
  | 'snow-peak'
  | 'optical-grid';

export interface DesktopWindowRect {
  x: number;
  y: number;
  w: number;
  h: number;
  visible: boolean;
}

export interface DesktopSceneState {
  preset: ScenePresetId;
  /** Tractor horizontal center position in CSS pixels */
  tractorX: number;
  /** Tractor wheel spin angle in radians */
  tractorWheelAngle: number;
  tractorVisible: boolean;
  finderWindow: DesktopWindowRect;
  spotifyWindow: DesktopWindowRect;
  /** Extra slight tilt/angle on Finder window for Image 4 diagonal edge */
  finderTiltDeg: number;
  /** Snow peak prominence (high in Image 3 snow-peak preset) */
  snowPeakBoost: number;
}

export interface ScenePresetDefinition {
  id: ScenePresetId;
  label: string;
  description: string;
  referenceImage: string;
}

export const SCENE_PRESETS: ScenePresetDefinition[] = [
  {
    id: 'tractor-pass',
    label: 'Tractor Pass',
    description: 'Yellow snowplow refracting right behind the curved left bevel (Ref #1 & #6)',
    referenceImage: '/assets/aistudio/image_149001d4.png',
  },
  {
    id: 'finder-spotify',
    label: 'Finder & Spotify',
    description: 'Dark Finder sidebar + Spotify White Christmas behind full dock (Ref #2)',
    referenceImage: '/assets/aistudio/image_451071b7.png',
  },
  {
    id: 'clean-wallpaper',
    label: 'Wallpaper Only',
    description: 'Pure Liquid Glass Dock floating over the uploaded snowy cabin wallpaper',
    referenceImage: '/assets/aistudio/image_3e9ca8d9.png',
  },
  {
    id: 'snow-peak',
    label: 'Snow Peak',
    description: 'Bright snow ridge bending across the upper glass rim (Ref #3)',
    referenceImage: '/assets/aistudio/image_f6bc5b06.png',
  },
  {
    id: 'optical-grid',
    label: 'Optical Grid',
    description: 'High-contrast geometric pattern & crisp text to inspect refraction & dispersion',
    referenceImage: '/assets/aistudio/image_5f7b0a43.png',
  },
];

export function createSceneStateForPreset(
  preset: ScenePresetId,
  viewportW: number,
  viewportH: number,
): DesktopSceneState {
  const dockW = 481;
  const dockLeft = (viewportW - dockW) * 0.5;
  const dockTop = viewportH - 95;

  switch (preset) {
    case 'tractor-pass':
      return {
        preset,
        // Positioned right behind the left curved corner of the dock (matching Ref #1 & #6!)
        tractorX: dockLeft + 26,
        tractorWheelAngle: 0.4,
        tractorVisible: true,
        finderWindow: {
          x: Math.max(24, dockLeft - 240),
          y: 68,
          w: 500,
          h: Math.max(360, dockTop - 210),
          visible: false,
        },
        spotifyWindow: {
          x: dockLeft + 196,
          y: Math.max(46, dockTop - 375),
          w: 560,
          h: 448,
          visible: true,
        },
        finderTiltDeg: 0,
        snowPeakBoost: 0.25,
      };

    case 'finder-spotify':
      return {
        preset,
        tractorX: dockLeft - 140,
        tractorWheelAngle: 0,
        tractorVisible: false,
        finderWindow: {
          x: Math.max(32, dockLeft - 120),
          y: Math.max(54, dockTop - 355),
          w: 440,
          h: 392,
          visible: true,
        },
        spotifyWindow: {
          x: dockLeft + 244,
          y: Math.max(50, dockTop - 365),
          w: 540,
          h: 438,
          visible: true,
        },
        finderTiltDeg: 0,
        snowPeakBoost: 0.12,
      };

    case 'snow-peak':
      return {
        preset,
        tractorX: dockLeft - 170,
        tractorWheelAngle: 0,
        tractorVisible: false,
        finderWindow: {
          x: 48,
          y: 64,
          w: 420,
          h: 340,
          visible: false,
        },
        spotifyWindow: {
          x: dockLeft + 236,
          y: Math.max(48, dockTop - 368),
          w: 540,
          h: 440,
          visible: true,
        },
        finderTiltDeg: 0,
        snowPeakBoost: 1.0,
      };

    case 'clean-wallpaper':
      return {
        preset,
        tractorX: dockLeft - 170,
        tractorWheelAngle: 0,
        tractorVisible: false,
        finderWindow: {
          x: Math.max(32, dockLeft - 120),
          y: Math.max(54, dockTop - 355),
          w: 440,
          h: 392,
          visible: false,
        },
        spotifyWindow: {
          x: dockLeft + 244,
          y: Math.max(50, dockTop - 365),
          w: 540,
          h: 438,
          visible: false,
        },
        finderTiltDeg: 0,
        snowPeakBoost: 0,
      };

    case 'optical-grid':
      return {
        preset,
        tractorX: dockLeft + 18,
        tractorWheelAngle: 0,
        tractorVisible: true,
        finderWindow: {
          x: 60,
          y: 80,
          w: 420,
          h: 360,
          visible: false,
        },
        spotifyWindow: {
          x: dockLeft + 240,
          y: Math.max(60, dockTop - 360),
          w: 520,
          h: 430,
          visible: false,
        },
        finderTiltDeg: 0,
        snowPeakBoost: 0,
      };
  }
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const cr = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + cr, y);
  ctx.arcTo(x + w, y, x + w, y + h, cr);
  ctx.arcTo(x + w, y + h, x, y + h, cr);
  ctx.arcTo(x, y + h, x, y, cr);
  ctx.arcTo(x, y, x + w, y, cr);
  ctx.closePath();
}

/**
 * Draws the stylized twilight snowy mountain landscape seen in all 6 screenshots:
 * warm peach-sunset illuminated upper ridges, deep twilight periwinkle-indigo shaded snow hills,
 * dark rocky overhangs, winter silhouette foliage on the left, and crisp foreground snowdrift.
 */
function drawTwilightSnowWallpaper(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  snowPeakBoost: number,
) {
  // 1. Sky / upper mountain dusk backdrop
  const skyGrad = ctx.createLinearGradient(0, 0, w * 0.65, h);
  skyGrad.addColorStop(0, '#1e2038');
  skyGrad.addColorStop(0.24, '#463f63');
  skyGrad.addColorStop(0.46, '#9c6e76');
  skyGrad.addColorStop(0.66, '#d99a78');
  skyGrad.addColorStop(0.84, '#565c8c');
  skyGrad.addColorStop(1, '#262b4d');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // 2. Warm golden-peach horizon sunset wash (visible in upper-left/mid snow slopes of Ref #3 & #4)
  const sunGlow = ctx.createRadialGradient(w * 0.34, h * 0.34, 20, w * 0.34, h * 0.38, w * 0.55);
  sunGlow.addColorStop(0, 'rgba(255, 200, 138, 0.72)');
  sunGlow.addColorStop(0.35, 'rgba(222, 134, 114, 0.45)');
  sunGlow.addColorStop(0.7, 'rgba(92, 86, 138, 0.2)');
  sunGlow.addColorStop(1, 'rgba(28, 32, 62, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, w, h);

  // 3. Distant sunlit alpine ridge
  ctx.beginPath();
  ctx.moveTo(0, h * 0.42);
  ctx.bezierCurveTo(w * 0.16, h * 0.28, w * 0.32, h * 0.31, w * 0.48, h * 0.44);
  ctx.bezierCurveTo(w * 0.65, h * 0.33, w * 0.84, h * 0.38, w, h * 0.46);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  const farHillGrad = ctx.createLinearGradient(0, h * 0.28, 0, h * 0.78);
  farHillGrad.addColorStop(0, '#dc9d7c');
  farHillGrad.addColorStop(0.34, '#a67a8a');
  farHillGrad.addColorStop(0.72, '#545a8b');
  farHillGrad.addColorStop(1, '#2d3258');
  ctx.fillStyle = farHillGrad;
  ctx.fill();

  // Soft sunlit horizontal snow strata bands (like painterly animation art in Ref #1 & #3)
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const yBase = h * (0.44 + i * 0.055);
    ctx.beginPath();
    ctx.moveTo(0, yBase);
    ctx.bezierCurveTo(w * 0.22, yBase - 24, w * 0.46, yBase + 18, w * 0.74, yBase - 12);
    ctx.lineTo(w, yBase + 14);
    ctx.lineTo(w, yBase + 38);
    ctx.lineTo(0, yBase + 38);
    ctx.closePath();
    ctx.fillStyle =
      i % 2 === 0
        ? 'rgba(232, 162, 134, 0.22)'
        : 'rgba(60, 66, 114, 0.28)';
    ctx.fill();
  }
  ctx.restore();

  // 4. Iconic left snow dome / hill with warm peach crown & deep blue-purple shadow (Ref #1, #5, #6!)
  ctx.beginPath();
  ctx.moveTo(-40, h * 0.62);
  ctx.bezierCurveTo(w * 0.08, h * 0.51, w * 0.24, h * 0.54, w * 0.36, h * 0.73);
  ctx.bezierCurveTo(w * 0.46, h * 0.80, w * 0.58, h * 0.74, w * 0.72, h * 0.84);
  ctx.lineTo(w, h * 0.86);
  ctx.lineTo(w, h);
  ctx.lineTo(-40, h);
  ctx.closePath();
  const midSnowGrad = ctx.createLinearGradient(w * 0.14, h * 0.51, w * 0.24, h * 0.96);
  midSnowGrad.addColorStop(0, '#c89288');
  midSnowGrad.addColorStop(0.18, '#7a78a4');
  midSnowGrad.addColorStop(0.45, '#464d80');
  midSnowGrad.addColorStop(0.85, '#2f3664');
  midSnowGrad.addColorStop(1, '#20264c');
  ctx.fillStyle = midSnowGrad;
  ctx.fill();

  // Warm rim light brushing the top of the left snowy mound
  ctx.beginPath();
  ctx.moveTo(w * 0.04, h * 0.59);
  ctx.bezierCurveTo(w * 0.14, h * 0.53, w * 0.25, h * 0.56, w * 0.32, h * 0.68);
  ctx.bezierCurveTo(w * 0.24, h * 0.61, w * 0.15, h * 0.59, w * 0.04, h * 0.63);
  ctx.closePath();
  ctx.fillStyle = 'rgba(232, 164, 134, 0.55)';
  ctx.fill();

  // Dark craggy rock crevices beneath the left snow dome (exact silhouette from Ref #1, #5, #6!)
  ctx.fillStyle = '#0e1121';
  ctx.beginPath();
  ctx.moveTo(w * 0.18, h * 0.73);
  ctx.bezierCurveTo(w * 0.22, h * 0.68, w * 0.29, h * 0.67, w * 0.33, h * 0.72);
  ctx.bezierCurveTo(w * 0.31, h * 0.77, w * 0.27, h * 0.78, w * 0.23, h * 0.75);
  ctx.bezierCurveTo(w * 0.20, h * 0.76, w * 0.18, h * 0.75, w * 0.18, h * 0.73);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(w * 0.07, h * 0.76);
  ctx.bezierCurveTo(w * 0.10, h * 0.72, w * 0.15, h * 0.73, w * 0.16, h * 0.77);
  ctx.bezierCurveTo(w * 0.13, h * 0.80, w * 0.08, h * 0.79, w * 0.07, h * 0.76);
  ctx.closePath();
  ctx.fill();

  // Silhouetted dark winter branches on far-left edge (Ref #1 & #5)
  ctx.save();
  ctx.strokeStyle = '#121320';
  ctx.fillStyle = '#121320';
  ctx.lineCap = 'round';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-10, h * 0.64);
  ctx.quadraticCurveTo(w * 0.05, h * 0.58, w * 0.09, h * 0.52);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(w * 0.04, h * 0.59);
  ctx.quadraticCurveTo(w * 0.08, h * 0.63, w * 0.12, h * 0.69);
  ctx.stroke();
  // Cluster leaves/twigs
  const twigSpots = [
    [0.03, 0.55, 16],
    [0.06, 0.53, 14],
    [0.08, 0.58, 12],
    [0.02, 0.61, 18],
    [0.09, 0.65, 11],
  ];
  for (const [rx, ry, rad] of twigSpots) {
    ctx.beginPath();
    ctx.ellipse(w * rx, h * ry, rad, rad * 0.62, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 5. Foreground crisp blue-indigo snowbank sweeping across the bottom
  ctx.beginPath();
  ctx.moveTo(0, h * 0.77);
  ctx.bezierCurveTo(w * 0.16, h * 0.75, w * 0.30, h * 0.79, w * 0.45, h * 0.85);
  ctx.bezierCurveTo(w * 0.65, h * 0.82, w * 0.84, h * 0.85, w, h * 0.84);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  const fgSnowGrad = ctx.createLinearGradient(0, h * 0.75, 0, h);
  fgSnowGrad.addColorStop(0, '#4f5890');
  fgSnowGrad.addColorStop(0.55, '#3b4379');
  fgSnowGrad.addColorStop(1, '#2a3264');
  ctx.fillStyle = fgSnowGrad;
  ctx.fill();

  // 6. Bright crisp white snow peak (prominent in 'snow-peak' Ref #3!)
  const dockCenterX = w * 0.5;
  const dockTopY = h - 90;
  if (snowPeakBoost > 0.5) {
    const peakHeight = 20 + snowPeakBoost * 102;
    const peakX = dockCenterX - 108;

    ctx.beginPath();
    ctx.moveTo(dockCenterX - 315, h);
    ctx.lineTo(dockCenterX - 275, dockTopY + 34);
    ctx.quadraticCurveTo(peakX - 62, dockTopY - peakHeight * 0.48, peakX, dockTopY - peakHeight);
    ctx.bezierCurveTo(
      peakX + 74,
      dockTopY - peakHeight * 0.42,
      dockCenterX + 34,
      dockTopY - 12,
      dockCenterX + 185,
      dockTopY + 8,
    );
    ctx.lineTo(dockCenterX + 260, h);
    ctx.closePath();

    const peakGrad = ctx.createLinearGradient(peakX, dockTopY - peakHeight, peakX + 40, h);
    peakGrad.addColorStop(0, '#eef4ff');
    peakGrad.addColorStop(0.30, '#d2ddf7');
    peakGrad.addColorStop(0.65, '#8697c8');
    peakGrad.addColorStop(1, '#39437e');
    ctx.fillStyle = peakGrad;
    ctx.fill();
  }

  // Organic snow ridge crest hugging the top edge of the dock (matching the glistening snow rim in Ref #1, #5, #6!)
  ctx.beginPath();
  ctx.moveTo(dockCenterX - 228, dockTopY + 4);
  ctx.bezierCurveTo(
    dockCenterX - 178,
    dockTopY - 9,
    dockCenterX - 108,
    dockTopY - 12,
    dockCenterX - 36,
    dockTopY - 4,
  );
  ctx.bezierCurveTo(
    dockCenterX + 36,
    dockTopY - 11,
    dockCenterX + 110,
    dockTopY - 5,
    dockCenterX + 182,
    dockTopY + 3,
  );
  ctx.lineTo(dockCenterX + 195, dockTopY + 28);
  ctx.lineTo(dockCenterX - 236, dockTopY + 28);
  ctx.closePath();
  const crestGrad = ctx.createLinearGradient(0, dockTopY - 12, 0, dockTopY + 24);
  crestGrad.addColorStop(0, 'rgba(232, 240, 255, 0.90)');
  crestGrad.addColorStop(0.55, 'rgba(155, 174, 218, 0.48)');
  crestGrad.addColorStop(1, 'rgba(60, 72, 128, 0.0)');
  ctx.fillStyle = crestGrad;
  ctx.fill();

  // 7. Crisp bright foreground snow strip along the very bottom edge (Ref #1-#6!)
  ctx.beginPath();
  ctx.moveTo(0, h - 14);
  ctx.bezierCurveTo(w * 0.16, h - 22, w * 0.30, h - 8, w * 0.46, h - 12);
  ctx.bezierCurveTo(w * 0.68, h - 16, w * 0.84, h - 22, w, h - 14);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  const bottomSnowGrad = ctx.createLinearGradient(0, h - 22, 0, h);
  bottomSnowGrad.addColorStop(0, '#c7d4f2');
  bottomSnowGrad.addColorStop(0.6, '#90a2d2');
  bottomSnowGrad.addColorStop(1, '#4f5e98');
  ctx.fillStyle = bottomSnowGrad;
  ctx.fill();
}

/**
 * Optical Lab Grid wallpaper: crisp architectural diagonal stripes, high-contrast color swatches,
 * and fine geometric typography behind the dock so every optical effect (Snell refraction, bevel
 * concavity, dispersion, specular rim) can be verified with laboratory precision.
 */
function drawOpticalLabWallpaper(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#101423');
  bg.addColorStop(0.5, '#1a2340');
  bg.addColorStop(1, '#0e1320');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle architectural grid
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.11)';
  ctx.lineWidth = 1;
  const step = 36;
  for (let x = 0; x <= w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(w, y + 0.5);
    ctx.stroke();
  }

  // High-contrast vertical optical test ribbons running right behind the dock
  const ribbonColors = [
    '#f4ce38',
    '#ffffff',
    '#2563eb',
    '#f97316',
    '#10b981',
    '#0b0d14',
    '#e11d48',
    '#e2e8f0',
  ];
  const dockLeft = (w - 500) * 0.5;
  const bandW = 64;
  ribbonColors.forEach((color, idx) => {
    const rx = dockLeft - 10 + idx * bandW;
    ctx.fillStyle = color;
    ctx.fillRect(rx, h - 220, bandW - 14, 220);
  });

  // High-contrast horizontal calibration bar crossing the top bevel of the dock
  const dockTop = h - 96;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(dockLeft - 60, dockTop - 8, 620, 14);
  ctx.fillStyle = '#090b12';
  ctx.font = '600 22px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillText(
    'LIQUID GLASS REFRACTION  •  SNELL BEVEL  •  CAUCHY DISPERSION',
    dockLeft - 24,
    dockTop - 20,
  );
}

/**
 * Draws the exact dark macOS Finder sidebar window from Ref #2 & #4:
 * iCloud Drive, spacerr, Macintosh HD, AirDrop, OrbStack.
 */
function drawFinderWindow(
  ctx: CanvasRenderingContext2D,
  rect: DesktopWindowRect,
  tiltDeg: number,
) {
  if (!rect.visible) return;
  ctx.save();
  if (Math.abs(tiltDeg) > 0.01) {
    const cx = rect.x + rect.w * 0.5;
    const cy = rect.y + rect.h * 0.5;
    ctx.translate(cx, cy);
    ctx.rotate((tiltDeg * Math.PI) / 180);
    ctx.translate(-cx, -cy);
  }

  // Drop shadow
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;
  drawRoundedRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 16);
  ctx.fillStyle = 'rgba(18, 19, 24, 0.94)';
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Clip inside window
  ctx.save();
  drawRoundedRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 16);
  ctx.clip();

  // Sidebar surface
  const sidebarW = Math.min(185, rect.w * 0.44);
  ctx.fillStyle = 'rgba(28, 30, 38, 0.92)';
  ctx.fillRect(rect.x, rect.y, sidebarW, rect.h);

  // Subtle right divider
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fillRect(rect.x + sidebarW, rect.y, 1, rect.h);

  // macOS Traffic lights
  const lights = ['#ff5f57', '#febc2e', '#28c840'];
  lights.forEach((col, i) => {
    ctx.beginPath();
    ctx.arc(rect.x + 22 + i * 20, rect.y + 22, 6, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  });

  // Main pane dark list rows (matching Ref #2)
  const contentX = rect.x + sidebarW + 16;
  const contentW = rect.w - sidebarW - 32;
  for (let i = 0; i < 8; i++) {
    const rowY = rect.y + 56 + i * 38;
    drawRoundedRectPath(ctx, contentX, rowY, contentW, 28, 6);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.045)' : 'rgba(255, 255, 255, 0.018)';
    ctx.fill();
  }

  // Sidebar items matching Ref #2 verbatim (bottom-aligned toward the dock edge!)
  const items = [
    { label: 'Recents', icon: 'clock' },
    { label: 'Desktop', icon: 'screen' },
    { label: 'Documents', icon: 'doc' },
    { label: 'Downloads', icon: 'down' },
    { label: 'iCloud Drive', icon: 'cloud' },
    { label: 'spacerr', icon: 'home' },
    { label: 'Macintosh HD', icon: 'drive' },
    { label: 'AirDrop', icon: 'airdrop' },
    { label: 'OrbStack', icon: 'box' },
  ];

  const startY = rect.y + rect.h - items.length * 36 - 8;
  ctx.font = '500 14px -apple-system, BlinkMacSystemFont, "DM Sans", sans-serif';
  ctx.textBaseline = 'middle';

  items.forEach((item, idx) => {
    const iy = startY + idx * 36;
    if (iy < rect.y + 44) return;
    const ix = rect.x + 24;

    // Minimal monochrome macOS outline icon
    ctx.strokeStyle = 'rgba(215, 222, 238, 0.72)';
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    if (item.icon === 'cloud') {
      ctx.arc(ix + 6, iy + 2, 4, Math.PI * 0.5, Math.PI * 1.5);
      ctx.arc(ix + 10, iy - 1, 5, Math.PI, Math.PI * 2);
      ctx.arc(ix + 14, iy + 2, 3.5, Math.PI * 1.5, Math.PI * 0.5);
      ctx.closePath();
    } else if (item.icon === 'home') {
      ctx.moveTo(ix + 2, iy + 1);
      ctx.lineTo(ix + 9, iy - 6);
      ctx.lineTo(ix + 16, iy + 1);
      ctx.moveTo(ix + 4, iy);
      ctx.lineTo(ix + 4, iy + 6);
      ctx.lineTo(ix + 14, iy + 6);
      ctx.lineTo(ix + 14, iy);
    } else if (item.icon === 'drive') {
      drawRoundedRectPath(ctx, ix + 2, iy - 4, 14, 9, 2.5);
      ctx.moveTo(ix + 4, iy + 2);
      ctx.lineTo(ix + 14, iy + 2);
    } else if (item.icon === 'airdrop') {
      ctx.arc(ix + 9, iy + 1, 7, Math.PI * 0.8, Math.PI * 2.2);
      ctx.moveTo(ix + 13, iy + 1);
      ctx.arc(ix + 9, iy + 1, 4, Math.PI * 0.8, Math.PI * 2.2);
    } else {
      drawRoundedRectPath(ctx, ix + 3, iy - 5, 12, 11, 2.5);
    }
    ctx.stroke();

    ctx.fillStyle = 'rgba(232, 236, 245, 0.88)';
    ctx.fillText(item.label, ix + 26, iy + 1);
  });

  ctx.restore();

  // Subtle window hairline border
  drawRoundedRectPath(ctx, rect.x + 0.5, rect.y + 0.5, rect.w - 1, rect.h - 1, 16);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws the exact dark Spotify / Music playlist window from all 6 screenshots:
 * Track 2: The Christmas Song - Frank Sinatra (warm amber-red collage cover)
 * Track 3: Mistletoe And Holly - Frank Sinatra (vivid royal-blue heart cover)
 * Track 4: White Christmas - Frank Sinatra (crimson framed Sinatra hat portrait right behind dock bevel!)
 */
function drawSpotifyWindow(ctx: CanvasRenderingContext2D, rect: DesktopWindowRect) {
  if (!rect.visible) return;
  ctx.save();

  ctx.shadowColor = 'rgba(0, 0, 0, 0.62)';
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 14;
  drawRoundedRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 16);
  ctx.fillStyle = '#07080a';
  ctx.fill();
  ctx.shadowColor = 'transparent';

  ctx.save();
  drawRoundedRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 16);
  ctx.clip();

  // Subtle top header gradient
  const headerGrad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + 115);
  headerGrad.addColorStop(0, 'rgba(34, 38, 48, 0.55)');
  headerGrad.addColorStop(1, 'rgba(7, 8, 10, 0)');
  ctx.fillStyle = headerGrad;
  ctx.fillRect(rect.x, rect.y, rect.w, 115);

  // macOS Traffic lights
  const lights = ['#ff5f57', '#febc2e', '#28c840'];
  lights.forEach((col, i) => {
    ctx.beginPath();
    ctx.arc(rect.x + 22 + i * 20, rect.y + 22, 6, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  });

  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.font = '500 12px -apple-system, BlinkMacSystemFont, "DM Sans", sans-serif';
  ctx.fillText('Holiday Classics', rect.x + 88, rect.y + 26);

  // Position tracks so Track 4 ("White Christmas") sits near the bottom-left edge right behind the dock bezel!
  const trackBaseY = rect.y + rect.h - 275;
  const artX = rect.x + 24;
  const numX = rect.x + 128;
  const titleX = rect.x + 168;

  // --- TRACK 2: The Christmas Song ---
  const t2Y = trackBaseY;
  ctx.save();
  drawRoundedRectPath(ctx, artX, t2Y, 64, 64, 7);
  ctx.clip();
  const c2Grad = ctx.createLinearGradient(artX, t2Y, artX + 64, t2Y + 64);
  c2Grad.addColorStop(0, '#ff8b2b');
  c2Grad.addColorStop(0.5, '#f24b24');
  c2Grad.addColorStop(1, '#c91c18');
  ctx.fillStyle = c2Grad;
  ctx.fillRect(artX, t2Y, 64, 64);
  // Collage tiles matching Ref #2
  ctx.fillStyle = '#251714';
  ctx.fillRect(artX + 8, t2Y + 6, 22, 22);
  ctx.fillStyle = '#ffe082';
  ctx.fillRect(artX + 10, t2Y + 32, 42, 20);
  ctx.fillStyle = '#781111';
  ctx.fillRect(artX + 34, t2Y + 8, 22, 22);
  ctx.restore();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText('2', numX, t2Y + 34);

  ctx.fillStyle = '#ffffff';
  ctx.font = '600 20px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillText('The Christmas Song (Merry...', titleX, t2Y + 26);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.66)';
  ctx.font = '400 16px "DM Sans", -apple-system, sans-serif';
  ctx.fillText('Frank Sinatra', titleX, t2Y + 50);

  // --- TRACK 3: Mistletoe And Holly (vivid royal-blue heart cover from Ref #1-#6) ---
  const t3Y = trackBaseY + 86;
  ctx.save();
  drawRoundedRectPath(ctx, artX, t3Y, 64, 64, 7);
  ctx.clip();
  const c3Grad = ctx.createLinearGradient(artX, t3Y, artX + 64, t3Y + 64);
  c3Grad.addColorStop(0, '#162dff');
  c3Grad.addColorStop(0.55, '#4c59ff');
  c3Grad.addColorStop(1, '#858eff');
  ctx.fillStyle = c3Grad;
  ctx.fillRect(artX, t3Y, 64, 64);
  // Crisp white centered heart
  ctx.fillStyle = '#ffffff';
  const hx = artX + 32;
  const hy = t3Y + 40;
  ctx.beginPath();
  ctx.moveTo(hx, hy + 11);
  ctx.bezierCurveTo(hx - 14, hy + 1, hx - 13, hy - 10, hx - 5.5, hy - 10);
  ctx.bezierCurveTo(hx - 1.5, hy - 10, hx, hy - 6.5, hx, hy - 5);
  ctx.bezierCurveTo(hx, hy - 6.5, hx + 1.5, hy - 10, hx + 5.5, hy - 10);
  ctx.bezierCurveTo(hx + 13, hy - 10, hx + 14, hy + 1, hx, hy + 11);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText('3', numX, t3Y + 34);

  ctx.fillStyle = '#ffffff';
  ctx.font = '600 20px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillText('Mistletoe And Holly - Rem...', titleX, t3Y + 26);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.66)';
  ctx.font = '400 16px "DM Sans", -apple-system, sans-serif';
  ctx.fillText('Frank Sinatra', titleX, t3Y + 50);

  // --- TRACK 4: White Christmas (iconic red-framed Sinatra portrait straddling the top dock bezel!) ---
  const t4Y = trackBaseY + 174;
  // Red album frame with cream-gold outer border
  ctx.save();
  drawRoundedRectPath(ctx, artX - 2, t4Y - 2, 76, 76, 8);
  ctx.fillStyle = '#c8a982';
  ctx.fill();
  drawRoundedRectPath(ctx, artX, t4Y, 72, 72, 6);
  ctx.clip();
  const sinatraBg = ctx.createLinearGradient(artX, t4Y, artX + 72, t4Y + 72);
  sinatraBg.addColorStop(0, '#8f1b1c');
  sinatraBg.addColorStop(0.55, '#681214');
  sinatraBg.addColorStop(1, '#3b090a');
  ctx.fillStyle = sinatraBg;
  ctx.fillRect(artX, t4Y, 72, 72);

  // Stylized warm portrait silhouette (fedora hat + smiling face + suit collar matching Ref #1 & #5)
  // Suit shoulders
  ctx.fillStyle = '#181415';
  ctx.beginPath();
  ctx.ellipse(artX + 34, t4Y + 74, 28, 20, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  // Face
  const faceGrad = ctx.createRadialGradient(artX + 37, t4Y + 40, 3, artX + 36, t4Y + 42, 18);
  faceGrad.addColorStop(0, '#f3d2b8');
  faceGrad.addColorStop(0.65, '#cfa082');
  faceGrad.addColorStop(1, '#7a5240');
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.ellipse(artX + 36, t4Y + 41, 13, 16, -0.1, 0, Math.PI * 2);
  ctx.fill();
  // Smile highlight
  ctx.strokeStyle = '#fff5ea';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(artX + 38, t4Y + 44, 5, 0.15, Math.PI * 0.72);
  ctx.stroke();
  // Iconic dark tilted fedora hat
  ctx.fillStyle = '#121012';
  ctx.save();
  ctx.translate(artX + 30, t4Y + 28);
  ctx.rotate(-0.34);
  ctx.beginPath();
  ctx.ellipse(0, 2, 23, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  drawRoundedRectPath(ctx, -13, -13, 25, 15, 5);
  ctx.fill();
  // Hat band
  ctx.fillStyle = '#4c3834';
  ctx.fillRect(-13, -2, 25, 3);
  ctx.restore();
  // Subtle "Sinatra" signature script accent on top-right of cover
  ctx.fillStyle = 'rgba(255, 224, 210, 0.85)';
  ctx.font = 'italic 500 9px Georgia, serif';
  ctx.fillText('Sinatra', artX + 44, t4Y + 18);
  ctx.restore();

  // "White Christmas" & "Frank Sinatra" positioned prominently right at dock top rim level!
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 21px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillText('White Christmas', artX + 94, t4Y + 34);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.font = '400 17px "DM Sans", -apple-system, sans-serif';
  ctx.fillText('Frank Sinatra', artX + 94, t4Y + 58);

  // Plus icon circle (+) matching Ref #2, #3, #4
  const plusX = artX + 278;
  const plusY = t4Y + 36;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(plusX, plusY, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(plusX - 4.5, plusY);
  ctx.lineTo(plusX + 4.5, plusY);
  ctx.moveTo(plusX, plusY - 4.5);
  ctx.lineTo(plusX, plusY + 4.5);
  ctx.stroke();

  // Timestamp 0:46
  ctx.fillStyle = 'rgba(255, 255, 255, 0.66)';
  ctx.font = '400 14px "JetBrains Mono", monospace';
  ctx.fillText('0:46', rect.x + rect.w - 64, t4Y + 68);

  ctx.restore();

  // Crisp subtle window border
  drawRoundedRectPath(ctx, rect.x + 0.5, rect.y + 0.5, rect.w - 1, rect.h - 1, 16);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws the exact charming yellow snowplow tractor seen in Ref #1, #5, and #6:
 * yellow cab + blue reflective window + roof amber beacon + black exhaust pipe +
 * yellow front hood + front plow blade + dark tracked treads with 4 white spoked wheels!
 */
export function drawYellowSnowplow(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  groundY: number,
  wheelAngle: number,
) {
  ctx.save();
  const baseW = 104;
  const x = centerX - baseW * 0.5;
  const y = groundY;

  // Soft ground shadow
  ctx.fillStyle = 'rgba(8, 12, 26, 0.42)';
  ctx.beginPath();
  ctx.ellipse(centerX, y + 1, 52, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Front silver-gray snow blade (right side of tractor, matching Ref #5)
  ctx.save();
  ctx.fillStyle = '#9ea6b5';
  ctx.beginPath();
  ctx.moveTo(x + 96, y - 34);
  ctx.quadraticCurveTo(x + 114, y - 22, x + 116, y - 4);
  ctx.lineTo(x + 96, y - 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#606878';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  // Exhaust pipe (vertical dark stack in front of cab)
  ctx.fillStyle = '#1b1e26';
  drawRoundedRectPath(ctx, x + 78, y - 62, 5, 22, 2);
  ctx.fill();

  // Amber-brown beacon on cab roof
  ctx.fillStyle = '#9a6b48';
  drawRoundedRectPath(ctx, x + 39, y - 74, 12, 7, 2.5);
  ctx.fill();

  // Cab roof lip
  ctx.fillStyle = '#2d313d';
  drawRoundedRectPath(ctx, x + 14, y - 68, 57, 5, 2);
  ctx.fill();

  // Yellow cab body
  const cabGrad = ctx.createLinearGradient(x, y - 65, x, y - 20);
  cabGrad.addColorStop(0, '#f9d83b');
  cabGrad.addColorStop(0.65, '#f2c622');
  cabGrad.addColorStop(1, '#dca712');
  ctx.fillStyle = cabGrad;
  drawRoundedRectPath(ctx, x + 17, y - 64, 52, 34, 5);
  ctx.fill();

  // Sky-blue reflective cab window
  const winGrad = ctx.createLinearGradient(x + 25, y - 58, x + 62, y - 38);
  winGrad.addColorStop(0, '#c2e4ff');
  winGrad.addColorStop(0.45, '#7cbcf9');
  winGrad.addColorStop(1, '#4c8fe6');
  ctx.fillStyle = winGrad;
  drawRoundedRectPath(ctx, x + 25, y - 57, 36, 20, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(24, 34, 52, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Yellow lower main hull / engine hood
  const bodyGrad = ctx.createLinearGradient(x, y - 39, x, y - 15);
  bodyGrad.addColorStop(0, '#f7d434');
  bodyGrad.addColorStop(0.55, '#ecc01c');
  bodyGrad.addColorStop(1, '#cfa014');
  ctx.fillStyle = bodyGrad;
  drawRoundedRectPath(ctx, x + 4, y - 40, 95, 24, 6);
  ctx.fill();

  // Subtle horizontal seam stripe on hood
  ctx.fillStyle = 'rgba(130, 88, 10, 0.35)';
  ctx.fillRect(x + 6, y - 22, 91, 3);

  // Dark rubber caterpillar tread track
  ctx.fillStyle = '#1b1f29';
  drawRoundedRectPath(ctx, x + 1, y - 21, 98, 22, 11);
  ctx.fill();
  ctx.strokeStyle = '#394052';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // 4 Crisp White Spoked Wheels inside treads (matching Ref #1, #5, #6!)
  const wheelCount = 4;
  for (let i = 0; i < wheelCount; i++) {
    const wx = x + 15 + i * 23.2;
    const wy = y - 10;
    const wr = 8.4;

    ctx.beginPath();
    ctx.arc(wx, wy, wr, 0, Math.PI * 2);
    ctx.fillStyle = '#e7edf7';
    ctx.fill();

    // Inner spokes
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(wheelAngle);
    ctx.strokeStyle = '#252a38';
    ctx.lineWidth = 1.6;
    for (let s = 0; s < 5; s++) {
      const a = (s * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * (wr - 1.5), Math.sin(a) * (wr - 1.5));
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 2.3, 0, Math.PI * 2);
    ctx.fillStyle = '#1d212d';
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawCoverWallpaper(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  width: number,
  height: number,
) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (iw <= 0 || ih <= 0) return;

  const scale = Math.max(width / iw, height / ih);
  const drawW = iw * scale;
  const drawH = ih * scale;
  const dx = (width - drawW) * 0.5;
  const dy = (height - drawH) * 0.5;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, dx, dy, drawW, drawH);
}

/**
 * Renders the complete desktop scene (real uploaded wallpaper + Finder + Spotify + yellow tractor)
 * onto the given 2D canvas context at logical CSS dimensions (width x height).
 */
export function renderDesktopScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: DesktopSceneState,
  wallpaperImg?: HTMLImageElement | null,
) {
  ctx.clearRect(0, 0, width, height);

  if (state.preset === 'optical-grid') {
    drawOpticalLabWallpaper(ctx, width, height);
  } else if (wallpaperImg && wallpaperImg.complete && wallpaperImg.naturalWidth > 0) {
    drawCoverWallpaper(ctx, wallpaperImg, width, height);

    // Optional snow-peak ridge overlay specifically for the 'snow-peak' preset (Ref #3)
    if (state.snowPeakBoost > 0.65) {
      const dockCenterX = width * 0.5;
      const dockTopY = height - 95;
      const peakHeight = 112;
      const peakX = dockCenterX - 105;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(dockCenterX - 310, height);
      ctx.lineTo(dockCenterX - 270, dockTopY + 34);
      ctx.quadraticCurveTo(peakX - 60, dockTopY - peakHeight * 0.48, peakX, dockTopY - peakHeight);
      ctx.bezierCurveTo(
        peakX + 74,
        dockTopY - peakHeight * 0.42,
        dockCenterX + 34,
        dockTopY - 10,
        dockCenterX + 185,
        dockTopY + 12,
      );
      ctx.lineTo(dockCenterX + 250, height);
      ctx.closePath();
      const peakGrad = ctx.createLinearGradient(peakX, dockTopY - peakHeight, peakX + 40, height);
      peakGrad.addColorStop(0, '#eef4ff');
      peakGrad.addColorStop(0.32, '#d2ddf7');
      peakGrad.addColorStop(0.68, '#8697c8');
      peakGrad.addColorStop(1, '#39437e');
      ctx.fillStyle = peakGrad;
      ctx.fill();
      ctx.restore();
    }
  } else {
    drawTwilightSnowWallpaper(ctx, width, height, state.snowPeakBoost);
  }

  // Draw Finder window (left/back)
  drawFinderWindow(ctx, state.finderWindow, state.finderTiltDeg);

  // Draw Spotify window (right/middle)
  drawSpotifyWindow(ctx, state.spotifyWindow);

  // Draw Yellow Snowplow Tractor driving along the bottom snow edge right behind the dock!
  if (state.tractorVisible) {
    drawYellowSnowplow(ctx, state.tractorX, height - 10, state.tractorWheelAngle);
  }
}
