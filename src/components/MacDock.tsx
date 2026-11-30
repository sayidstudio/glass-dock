import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  FinderIcon,
  SettingsIcon,
  ClaudeIcon,
  SunDomeIcon,
  SpotifyIcon,
  LiquidTrashIcon,
} from './DockIcons';
import { LiquidGlassSurface } from './LiquidGlassSurface';
import { GlassOpticsConfig } from '../utils/glassOptics';
import { TAHOE_DOCK_METRICS, computeDockSlots } from '../utils/dockPhysics';
import { DesktopSceneState } from '../scene/desktopRenderer';

export type DockAppId = 'finder' | 'settings' | 'claude' | 'sun' | 'spotify' | 'trash';

export interface MacDockProps {
  sceneCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  sceneState: DesktopSceneState;
  wallpaperImgRef: React.RefObject<HTMLImageElement | null>;
  viewportWidth: number;
  viewportHeight: number;
  /** Offset from default centered bottom position (supports dragging dock to inspect optics anywhere!) */
  dockOffset: { x: number; y: number };
  onDockOffsetChange: (offset: { x: number; y: number }) => void;
  optics: GlassOpticsConfig;
  renderVersion: number;
  onAppLaunch: (appId: DockAppId) => void;
  activeApps: Partial<Record<DockAppId, boolean>>;
  /** Optional scale transform for Close-Up macro inspection mode (matching Ref #5 & #6!) */
  closeUpZoom: boolean;
  /** Combined DPR * pinch-zoom * close-up zoom multiplier for razor-sharp supersampling */
  effectiveZoomScale: number;
}

interface AppItemDef {
  id: Exclude<DockAppId, 'trash'>;
  name: string;
  renderIcon: (size: number) => React.ReactNode;
}

const DOCK_APPS: AppItemDef[] = [
  { id: 'finder', name: 'Finder', renderIcon: (s) => <FinderIcon size={s} /> },
  { id: 'settings', name: 'System Settings', renderIcon: (s) => <SettingsIcon size={s} /> },
  { id: 'claude', name: 'Claude', renderIcon: (s) => <ClaudeIcon size={s} /> },
  { id: 'sun', name: 'Daylight', renderIcon: (s) => <SunDomeIcon size={s} /> },
  { id: 'spotify', name: 'Spotify', renderIcon: (s) => <SpotifyIcon size={s} /> },
];

export const MacDock: React.FC<MacDockProps> = ({
  sceneCanvasRef,
  sceneState,
  wallpaperImgRef,
  viewportWidth,
  viewportHeight,
  dockOffset,
  onDockOffsetChange,
  optics,
  renderVersion,
  onAppLaunch,
  activeApps,
  closeUpZoom,
  effectiveZoomScale,
}) => {
  const [cursorLocalX, setCursorLocalX] = useState<number | null>(null);
  const [hoveredId, setHoveredId] = useState<DockAppId | null>(null);
  const [bouncingId, setBouncingId] = useState<DockAppId | null>(null);
  const dockRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    startClientX: number;
    startClientY: number;
    startOffsetX: number;
    startOffsetY: number;
    moved: boolean;
  } | null>(null);

  const slots = useMemo(
    () => computeDockSlots(DOCK_APPS.length, cursorLocalX, optics.magnification, TAHOE_DOCK_METRICS),
    [cursorLocalX, optics.magnification],
  );

  // Compute exact viewport coordinates of the dock capsule for pixel-locked WebGL texture cropping
  const dockWidth = slots.totalWidth;
  const dockHeight = slots.totalHeight;
  const baseLeft = (viewportWidth - dockWidth) * 0.5;
  const baseTop = viewportHeight - dockHeight - 12;
  const dockLeft = Math.max(12, Math.min(viewportWidth - dockWidth - 12, baseLeft + dockOffset.x));
  const dockTop = Math.max(44, Math.min(viewportHeight - dockHeight - 6, baseTop + dockOffset.y));

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (dragStateRef.current?.active) {
        const dx = e.clientX - dragStateRef.current.startClientX;
        const dy = e.clientY - dragStateRef.current.startClientY;
        if (Math.hypot(dx, dy) > 4) {
          dragStateRef.current.moved = true;
        }
        onDockOffsetChange({
          x: dragStateRef.current.startOffsetX + dx,
          y: dragStateRef.current.startOffsetY + dy,
        });
        return;
      }

      const rect = dockRef.current?.getBoundingClientRect();
      if (!rect) return;
      const scaleFactor = closeUpZoom ? 1.55 : 1;
      setCursorLocalX((e.clientX - rect.left) / scaleFactor);
    },
    [closeUpZoom, onDockOffsetChange],
  );

  const handlePointerLeave = useCallback(() => {
    if (!dragStateRef.current?.active) {
      setCursorLocalX(null);
      setHoveredId(null);
    }
  }, []);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      // Allow dragging dock directly from glass background or with alt/shift anywhere on dock
      if ((e.target as HTMLElement).closest('button') && !e.altKey) {
        return;
      }
      e.currentTarget.setPointerCapture(e.pointerId);
      dragStateRef.current = {
        active: true,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startOffsetX: dockOffset.x,
        startOffsetY: dockOffset.y,
        moved: false,
      };
    },
    [dockOffset.x, dockOffset.y],
  );

  const handlePointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStateRef.current?.active) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      dragStateRef.current = null;
    }
  }, []);

  const triggerAppClick = useCallback(
    (appId: DockAppId) => {
      setBouncingId(appId);
      onAppLaunch(appId);
      window.setTimeout(() => {
        setBouncingId((prev) => (prev === appId ? null : prev));
      }, 650);
    },
    [onAppLaunch],
  );

  return (
    <nav
      aria-label="macOS Tahoe Liquid Glass Dock"
      data-testid="macos-dock"
      ref={dockRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className="fixed z-20 select-none touch-none"
      style={{
        left: dockLeft,
        top: dockTop,
        width: dockWidth,
        height: dockHeight,
        cursor: dragStateRef.current?.active ? 'grabbing' : 'grab',
      }}
    >
      {/* Layer 1: Physically-Based Real-Time WebGL2 Liquid Glass Optical Capsule */}
      <LiquidGlassSurface
        sceneCanvasRef={sceneCanvasRef}
        sceneState={sceneState}
        wallpaperImgRef={wallpaperImgRef}
        viewportWidth={viewportWidth}
        viewportHeight={viewportHeight}
        dockLeft={dockLeft}
        dockTop={dockTop}
        dockWidth={dockWidth}
        dockHeight={dockHeight}
        optics={optics}
        renderVersion={renderVersion}
        effectiveZoomScale={effectiveZoomScale}
      />

      {/* Layer 2: Interactive macOS Tahoe App Icons + Glass Divider + Liquid Trash */}
      <div className="relative z-10 h-full w-full pointer-events-none">
        {DOCK_APPS.map((app, i) => {
          const slot = slots.appSlots[i];
          const isHovered = hoveredId === app.id;
          const isBouncing = bouncingId === app.id;
          const isActive = Boolean(activeApps[app.id]);

          return (
            <div
              key={app.id}
              className="absolute flex flex-col items-center pointer-events-auto"
              style={{
                left: slot.centerX - slot.size * 0.5,
                bottom: TAHOE_DOCK_METRICS.paddingY,
                width: slot.size,
                height: slot.size,
                transform: `translate3d(0, ${slot.liftY}px, 0)`,
                transition: cursorLocalX === null ? 'all 180ms cubic-bezier(0.16, 1, 0.3, 1)' : 'none',
              }}
            >
              {/* macOS Floating Tooltip above hovered icon */}
              {isHovered && (
                <div
                  role="tooltip"
                  className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#161925]/88 px-2.5 py-1 text-[12px] font-medium text-white/95 shadow-[0_6px_18px_rgba(0,0,0,0.45)] ring-1 ring-white/20"
                >
                  {app.name}
                </div>
              )}

              <button
                type="button"
                aria-label={app.name}
                onMouseEnter={() => setHoveredId(app.id)}
                onMouseLeave={() => setHoveredId((prev) => (prev === app.id ? null : prev))}
                onFocus={() => setHoveredId(app.id)}
                onBlur={() => setHoveredId((prev) => (prev === app.id ? null : prev))}
                onClick={() => triggerAppClick(app.id)}
                className={`group relative flex h-full w-full items-center justify-center rounded-[22.5%] outline-none focus-visible:ring-2 focus-visible:ring-white/90 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent active:brightness-90 ${
                  isBouncing ? 'animate-dock-bounce' : ''
                }`}
              >
                {app.renderIcon(slot.size)}
              </button>

              {/* Subtle running app dot (only shown when user opens/toggles an app) */}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-[8px] h-[3.5px] w-[3.5px] rounded-full bg-white/85 shadow-[0_0_4px_rgba(255,255,255,0.8)]"
                />
              )}
            </div>
          );
        })}

        {/* Delicate 1px Translucent Glass Vertical Divider matching Ref #2, #3, #4 */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[16px] bottom-[16px] w-[1px]"
          style={{
            left: slots.separatorX,
            background:
              'linear-gradient(180deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.36) 22%, rgba(255,255,255,0.36) 78%, rgba(255,255,255,0.06) 100%)',
          }}
        />

        {/* macOS Tahoe Liquid Glass Trash Bin */}
        <div
          className="absolute flex flex-col items-center pointer-events-auto"
          style={{
            left: slots.trashSlot.centerX - slots.trashSlot.size * 0.5,
            bottom: TAHOE_DOCK_METRICS.paddingY,
            width: slots.trashSlot.size,
            height: slots.trashSlot.size,
            transform: `translate3d(0, ${slots.trashSlot.liftY}px, 0)`,
            transition: cursorLocalX === null ? 'all 180ms cubic-bezier(0.16, 1, 0.3, 1)' : 'none',
          }}
        >
          {hoveredId === 'trash' && (
            <div
              role="tooltip"
              className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#161925]/88 px-2.5 py-1 text-[12px] font-medium text-white/95 shadow-[0_6px_18px_rgba(0,0,0,0.45)] ring-1 ring-white/20"
            >
              Trash
            </div>
          )}

          <button
            type="button"
            aria-label="Trash"
            onMouseEnter={() => setHoveredId('trash')}
            onMouseLeave={() => setHoveredId((prev) => (prev === 'trash' ? null : prev))}
            onFocus={() => setHoveredId('trash')}
            onBlur={() => setHoveredId((prev) => (prev === 'trash' ? null : prev))}
            onClick={() => triggerAppClick('trash')}
            className={`relative flex h-full w-full items-center justify-center rounded-[18%] outline-none focus-visible:ring-2 focus-visible:ring-white/90 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent active:brightness-90 ${
              bouncingId === 'trash' ? 'animate-dock-bounce' : ''
            }`}
          >
            <LiquidTrashIcon size={slots.trashSlot.size} />
          </button>
        </div>
      </div>
    </nav>
  );
};
