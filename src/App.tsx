import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  DesktopSceneState,
  REAL_WALLPAPER_URL,
  ScenePresetId,
  createSceneStateForPreset,
  renderDesktopScene,
} from './scene/desktopRenderer';
import { MacDock, DockAppId } from './components/MacDock';
import { MenuBar } from './components/MenuBar';
import { OpticsInspector } from './components/OpticsInspector';
import { ReferenceCompareModal } from './components/ReferenceCompareModal';
import {
  GlassOpticsConfig,
  TAHOE_EXACT_OPTICS,
  clampOpticsConfig,
  computeAdaptiveBackingDpr,
} from './utils/glassOptics';

type DragTarget = 'tractor' | 'finder' | 'spotify' | null;

export default function App() {
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1440,
    h: typeof window !== 'undefined' ? window.innerHeight : 900,
  }));

  const [activePreset, setActivePreset] = useState<ScenePresetId>('tractor-pass');
  const [sceneState, setSceneState] = useState<DesktopSceneState>(() =>
    createSceneStateForPreset(
      'tractor-pass',
      typeof window !== 'undefined' ? window.innerWidth : 1440,
      typeof window !== 'undefined' ? window.innerHeight : 900,
    ),
  );
  const [optics, setOptics] = useState<GlassOpticsConfig>(TAHOE_EXACT_OPTICS);
  const [dockOffset, setDockOffset] = useState({ x: 0, y: 0 });
  const [tractorDriving, setTractorDriving] = useState(false);
  const [closeUpZoom, setCloseUpZoom] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [activeApps, setActiveApps] = useState<Partial<Record<DockAppId, boolean>>>({});
  const [renderVersion, setRenderVersion] = useState(1);
  const [wallpaperLoadedTick, setWallpaperLoadedTick] = useState(0);
  const [zoomDensity, setZoomDensity] = useState(() => ({
    dpr: typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
    visualScale:
      typeof window !== 'undefined' && window.visualViewport ? window.visualViewport.scale || 1 : 1,
  }));

  const sceneCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const wallpaperImgRef = useRef<HTMLImageElement | null>(null);
  const sceneStateRef = useRef(sceneState);
  sceneStateRef.current = sceneState;

  const dragRef = useRef<{
    target: DragTarget;
    startX: number;
    startY: number;
    initialX: number;
    initialY: number;
  } | null>(null);

  // Preload the user's real snowy cabin wallpaper image
  useEffect(() => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      wallpaperImgRef.current = img;
      setWallpaperLoadedTick((t) => t + 1);
    };
    img.src = REAL_WALLPAPER_URL;
  }, []);

  // Sync viewport size, browser zoom (Ctrl/Cmd +/- DPR), and trackpad/mobile pinch-zoom (visualViewport.scale)
  useEffect(() => {
    const syncZoomDensity = () => {
      const nextDpr = window.devicePixelRatio || 1;
      const nextVisual = window.visualViewport?.scale || 1;
      setZoomDensity((prev) =>
        Math.abs(prev.dpr - nextDpr) > 0.01 || Math.abs(prev.visualScale - nextVisual) > 0.01
          ? { dpr: nextDpr, visualScale: nextVisual }
          : prev,
      );
    };

    const handleResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setViewport((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
      setSceneState((prev) => createSceneStateForPreset(prev.preset, w, h));
      setDockOffset({ x: 0, y: 0 });
      syncZoomDensity();
    };

    window.addEventListener('resize', handleResize);
    const vv = window.visualViewport;
    if (vv) {
      vv.addEventListener('resize', syncZoomDensity);
      vv.addEventListener('scroll', syncZoomDensity);
    }

    // Listen to browser zoom DPR changes directly via matchMedia
    let mq: MediaQueryList | null = null;
    const attachResolutionWatcher = () => {
      if (mq) {
        mq.removeEventListener('change', onResolutionChange);
      }
      mq = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
      mq.addEventListener('change', onResolutionChange);
    };
    const onResolutionChange = () => {
      syncZoomDensity();
      attachResolutionWatcher();
    };
    attachResolutionWatcher();

    return () => {
      window.removeEventListener('resize', handleResize);
      if (vv) {
        vv.removeEventListener('resize', syncZoomDensity);
        vv.removeEventListener('scroll', syncZoomDensity);
      }
      if (mq) {
        mq.removeEventListener('change', onResolutionChange);
      }
    };
  }, []);

  const effectiveZoomScale =
    zoomDensity.dpr * zoomDensity.visualScale * (closeUpZoom ? 1.55 : 1);

  // Draw the adaptive Ultra-HD desktop scene canvas whenever sceneState, viewport, zoom, or wallpaper changes
  useEffect(() => {
    const canvas = sceneCanvasRef.current;
    if (!canvas) return;
    const sceneDpr = computeAdaptiveBackingDpr(
      zoomDensity.dpr,
      zoomDensity.visualScale,
      closeUpZoom ? 1.55 : 1,
      viewport.w,
      viewport.h,
      4096,
      4,
    );
    const targetW = Math.max(1, Math.round(viewport.w * sceneDpr));
    const targetH = Math.max(1, Math.round(viewport.h * sceneDpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.setTransform(sceneDpr, 0, 0, sceneDpr, 0, 0);
    renderDesktopScene(ctx, viewport.w, viewport.h, sceneState, wallpaperImgRef.current);
    ctx.restore();

    // Notify WebGL2 LiquidGlassSurface to re-sample at the latest zoom resolution
    setRenderVersion((v) => v + 1);
  }, [sceneState, viewport, wallpaperLoadedTick, zoomDensity, closeUpZoom]);

  // Smooth continuous snowplow tractor drive across the entire dock glass bezel
  useEffect(() => {
    if (!tractorDriving) return;
    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      setSceneState((prev) => {
        const dockCenter = viewport.w * 0.5;
        const minX = Math.max(80, dockCenter - 360);
        const maxX = Math.min(viewport.w - 80, dockCenter + 340);
        const speed = 78; // smooth steady plow pace
        let nextX = prev.tractorX + speed * dt;
        if (nextX > maxX) {
          nextX = minX;
        }
        return {
          ...prev,
          tractorVisible: true,
          tractorX: nextX,
          tractorWheelAngle: prev.tractorWheelAngle + dt * 4.4,
        };
      });

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [tractorDriving, viewport.w]);

  const handleSelectPreset = useCallback(
    (preset: ScenePresetId) => {
      setActivePreset(preset);
      setTractorDriving(false);
      setDockOffset({ x: 0, y: 0 });
      setSceneState(createSceneStateForPreset(preset, viewport.w, viewport.h));
    },
    [viewport.w, viewport.h],
  );

  const handleReset = useCallback(() => {
    setTractorDriving(false);
    setCloseUpZoom(false);
    setDockOffset({ x: 0, y: 0 });
    setOptics(TAHOE_EXACT_OPTICS);
    setSceneState(createSceneStateForPreset(activePreset, viewport.w, viewport.h));
  }, [activePreset, viewport.w, viewport.h]);

  const handleAppLaunch = useCallback((appId: DockAppId) => {
    setActiveApps((prev) => ({ ...prev, [appId]: true }));

    if (appId === 'finder') {
      setSceneState((prev) => ({
        ...prev,
        finderWindow: { ...prev.finderWindow, visible: !prev.finderWindow.visible },
      }));
    } else if (appId === 'spotify') {
      setSceneState((prev) => ({
        ...prev,
        spotifyWindow: { ...prev.spotifyWindow, visible: !prev.spotifyWindow.visible },
      }));
    } else if (appId === 'settings') {
      setInspectorOpen((prev) => !prev);
    } else if (appId === 'sun') {
      setSceneState((prev) => ({
        ...prev,
        snowPeakBoost: prev.snowPeakBoost > 0.6 ? 0.2 : 1.0,
      }));
    } else if (appId === 'claude') {
      setTractorDriving((prev) => !prev);
    } else if (appId === 'trash') {
      setCompareOpen((prev) => !prev);
    }
  }, []);

  // Keyboard shortcuts for fast testing & power-user control
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setTractorDriving((prev) => !prev);
      } else if (e.key === 'z' || e.key === 'Z') {
        setCloseUpZoom((prev) => !prev);
      } else if (e.key === 'r' || e.key === 'R') {
        handleReset();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleReset]);

  // Hit-test & drag Finder, Spotify, or Yellow Tractor directly on the desktop canvas!
  const handleDesktopPointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const x = e.clientX;
    const y = e.clientY;
    const s = sceneStateRef.current;

    // 1. Check yellow snowplow tractor first
    if (
      s.tractorVisible &&
      x >= s.tractorX - 65 &&
      x <= s.tractorX + 70 &&
      y >= viewport.h - 95 &&
      y <= viewport.h
    ) {
      setTractorDriving(false);
      e.currentTarget.setPointerCapture(e.pointerId);
      dragRef.current = {
        target: 'tractor',
        startX: x,
        startY: y,
        initialX: s.tractorX,
        initialY: 0,
      };
      return;
    }

    // 2. Check Spotify window
    const sp = s.spotifyWindow;
    if (sp.visible && x >= sp.x && x <= sp.x + sp.w && y >= sp.y && y <= sp.y + sp.h) {
      e.currentTarget.setPointerCapture(e.pointerId);
      dragRef.current = {
        target: 'spotify',
        startX: x,
        startY: y,
        initialX: sp.x,
        initialY: sp.y,
      };
      return;
    }

    // 3. Check Finder window
    const fn = s.finderWindow;
    if (fn.visible && x >= fn.x && x <= fn.x + fn.w && y >= fn.y && y <= fn.y + fn.h) {
      e.currentTarget.setPointerCapture(e.pointerId);
      dragRef.current = {
        target: 'finder',
        startX: x,
        startY: y,
        initialX: fn.x,
        initialY: fn.y,
      };
    }
  }, [viewport.h]);

  const handleDesktopPointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    if (drag.target === 'tractor') {
      setSceneState((prev) => ({
        ...prev,
        tractorX: Math.max(60, Math.min(viewport.w - 60, drag.initialX + dx)),
        tractorWheelAngle: prev.tractorWheelAngle + dx * 0.004,
      }));
    } else if (drag.target === 'spotify') {
      setSceneState((prev) => ({
        ...prev,
        spotifyWindow: {
          ...prev.spotifyWindow,
          x: drag.initialX + dx,
          y: Math.max(36, drag.initialY + dy),
        },
      }));
    } else if (drag.target === 'finder') {
      setSceneState((prev) => ({
        ...prev,
        finderWindow: {
          ...prev.finderWindow,
          x: drag.initialX + dx,
          y: Math.max(36, drag.initialY + dy),
        },
      }));
    }
  }, [viewport.w]);

  const handleDesktopPointerUp = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      dragRef.current = null;
    }
  }, []);

  return (
    <main
      className="relative h-screen w-screen overflow-hidden bg-[#090b12]"
      data-preset={activePreset}
      data-zoom={closeUpZoom ? 'closeup' : 'normal'}
    >
      {/* Top macOS Menu Bar */}
      <MenuBar
        activePreset={activePreset}
        onSelectPreset={handleSelectPreset}
        tractorDriving={tractorDriving}
        onToggleTractorDrive={() => setTractorDriving((prev) => !prev)}
        closeUpZoom={closeUpZoom}
        onToggleCloseUpZoom={() => setCloseUpZoom((prev) => !prev)}
        compareOpen={compareOpen}
        onToggleCompare={() => setCompareOpen((prev) => !prev)}
        inspectorOpen={inspectorOpen}
        onToggleInspector={() => setInspectorOpen((prev) => !prev)}
        onResetPositions={handleReset}
      />

      {/* Interactive Desktop Viewport (supports 1.55x Macro Close-Up focused cleanly on the Dock!) */}
      <div
        className="relative h-full w-full transition-transform duration-300 ease-out"
        style={{
          transformOrigin: '50% 96%',
          transform: closeUpZoom ? 'scale(1.55)' : 'scale(1)',
        }}
      >
        {/* Retina Interactive Desktop Scene Canvas (Wallpaper + Finder + Spotify + Yellow Tractor) */}
        <canvas
          ref={sceneCanvasRef}
          data-testid="desktop-scene-canvas"
          onPointerDown={handleDesktopPointerDown}
          onPointerMove={handleDesktopPointerMove}
          onPointerUp={handleDesktopPointerUp}
          className="block h-full w-full cursor-default touch-none"
        />

        {/* Real-Time WebGL2 Liquid Glass macOS Tahoe Dock */}
        <MacDock
          sceneCanvasRef={sceneCanvasRef}
          sceneState={sceneState}
          wallpaperImgRef={wallpaperImgRef}
          viewportWidth={viewport.w}
          viewportHeight={viewport.h}
          dockOffset={dockOffset}
          onDockOffsetChange={setDockOffset}
          optics={optics}
          renderVersion={renderVersion}
          onAppLaunch={handleAppLaunch}
          activeApps={activeApps}
          closeUpZoom={closeUpZoom}
          effectiveZoomScale={effectiveZoomScale}
        />
      </div>

      {/* Collapsible Side-by-Side Reference Comparison Overlay */}
      <ReferenceCompareModal
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        onSyncPreset={handleSelectPreset}
      />

      {/* Collapsible Liquid Glass Optics Calibrator */}
      <OpticsInspector
        open={inspectorOpen}
        onClose={() => setInspectorOpen(false)}
        optics={optics}
        onChangeOptics={(next) => setOptics(clampOpticsConfig(next))}
        activePreset={activePreset}
        onSelectPreset={handleSelectPreset}
      />
    </main>
  );
}
