import React from 'react';
import { SlidersHorizontal, Play, Pause, Columns2, ZoomIn, RotateCcw } from 'lucide-react';
import { SCENE_PRESETS, ScenePresetId } from '../scene/desktopRenderer';

interface MenuBarProps {
  activePreset: ScenePresetId;
  onSelectPreset: (preset: ScenePresetId) => void;
  tractorDriving: boolean;
  onToggleTractorDrive: () => void;
  closeUpZoom: boolean;
  onToggleCloseUpZoom: () => void;
  compareOpen: boolean;
  onToggleCompare: () => void;
  inspectorOpen: boolean;
  onToggleInspector: () => void;
  onResetPositions: () => void;
}

export const MenuBar: React.FC<MenuBarProps> = ({
  activePreset,
  onSelectPreset,
  tractorDriving,
  onToggleTractorDrive,
  closeUpZoom,
  onToggleCloseUpZoom,
  compareOpen,
  onToggleCompare,
  inspectorOpen,
  onToggleInspector,
  onResetPositions,
}) => {
  return (
    <header
      className="fixed top-0 left-0 right-0 z-30 flex h-9 items-center justify-between gap-4 border-b border-white/10 bg-[#0d101b]/72 px-4 text-[12px] text-white/90"
      aria-label="Desktop controls"
    >
      {/* Zone 1: Minimal Brand Mark */}
      <div className="flex items-center gap-2.5 shrink-0">
        <svg
          width="13"
          height="15"
          viewBox="0 0 14 17"
          fill="currentColor"
          aria-hidden="true"
          className="text-white/95"
        >
          <path d="M11.6 9.02c-.02-2.06 1.68-3.05 1.76-3.1-.96-1.4-2.46-1.59-2.99-1.61-1.27-.13-2.49.75-3.13.75-.65 0-1.65-.73-2.71-.71-1.4.02-2.69.81-3.41 2.06-1.46 2.53-.37 6.27 1.05 8.32.69 1.01 1.52 2.13 2.61 2.09 1.05-.04 1.45-.68 2.71-.68 1.26 0 1.62.68 2.72.66 1.12-.02 1.84-1.02 2.53-2.03.8-1.16 1.13-2.29 1.15-2.35-.03-.01-2.27-.87-2.29-3.4zM9.55 2.95c.58-.7.97-1.68.86-2.65-.83.03-1.85.56-2.45 1.26-.53.62-1 1.61-.87 2.56.93.07 1.88-.47 2.46-1.17z" />
        </svg>
        <span className="font-display font-semibold tracking-tight text-white whitespace-nowrap shrink-0">
          Tahoe Liquid Glass
        </span>
      </div>

      {/* Zone 2: Scene Presets (Single-Line Tabs matching the 6 uploaded reference views) */}
      <div
        role="tablist"
        aria-label="Reference scene presets"
        className="hidden lg:flex items-center gap-1 rounded-md bg-white/[0.06] p-0.5"
      >
        {SCENE_PRESETS.map((preset) => {
          const active = activePreset === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelectPreset(preset.id)}
              className={`rounded px-2.5 py-1 text-[11.5px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-white/18 text-white shadow-sm'
                  : 'text-white/65 hover:text-white hover:bg-white/[0.06]'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* Zone 3: Interactive Optical Controls */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onToggleTractorDrive}
          aria-pressed={tractorDriving}
          className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-[11.5px] font-medium transition-colors whitespace-nowrap shrink-0 ${
            tractorDriving
              ? 'bg-amber-400/20 text-amber-200 ring-1 ring-amber-300/35'
              : 'text-white/80 hover:bg-white/10 hover:text-white'
          }`}
        >
          {tractorDriving ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          <span>{tractorDriving ? 'Pause Tractor' : 'Drive Tractor'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleCloseUpZoom}
          aria-pressed={closeUpZoom}
          className={`hidden sm:flex items-center gap-1.5 rounded px-2.5 py-1 text-[11.5px] font-medium transition-colors whitespace-nowrap shrink-0 ${
            closeUpZoom
              ? 'bg-sky-400/22 text-sky-200 ring-1 ring-sky-300/35'
              : 'text-white/80 hover:bg-white/10 hover:text-white'
          }`}
        >
          <ZoomIn className="h-3.5 w-3.5" />
          <span>{closeUpZoom ? '1x View' : 'Close-Up'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleCompare}
          aria-pressed={compareOpen}
          className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-[11.5px] font-medium transition-colors whitespace-nowrap shrink-0 ${
            compareOpen
              ? 'bg-white/20 text-white ring-1 ring-white/30'
              : 'text-white/80 hover:bg-white/10 hover:text-white'
          }`}
        >
          <Columns2 className="h-3.5 w-3.5" />
          <span>Compare</span>
        </button>

        <button
          type="button"
          onClick={onToggleInspector}
          aria-pressed={inspectorOpen}
          className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-[11.5px] font-medium transition-colors whitespace-nowrap shrink-0 ${
            inspectorOpen
              ? 'bg-white text-[#0d101b]'
              : 'bg-white/12 text-white hover:bg-white/20'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Optics</span>
        </button>

        <button
          type="button"
          onClick={onResetPositions}
          aria-label="Reset scene and dock position"
          title="Reset scene"
          className="flex h-6 w-6 items-center justify-center rounded text-white/65 transition-colors hover:bg-white/10 hover:text-white shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>
    </header>
  );
};
