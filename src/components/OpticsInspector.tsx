import React from 'react';
import { X, RotateCcw } from 'lucide-react';
import { GlassOpticsConfig, TAHOE_EXACT_OPTICS } from '../utils/glassOptics';
import { SCENE_PRESETS, ScenePresetId } from '../scene/desktopRenderer';

interface OpticsInspectorProps {
  open: boolean;
  onClose: () => void;
  optics: GlassOpticsConfig;
  onChangeOptics: (next: GlassOpticsConfig) => void;
  activePreset: ScenePresetId;
  onSelectPreset: (preset: ScenePresetId) => void;
}

interface SliderControlDef {
  key: keyof GlassOpticsConfig;
  label: string;
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
}

const SLIDER_CONTROLS: SliderControlDef[] = [
  {
    key: 'ior',
    label: 'Refractive Index (IOR)',
    min: 1.1,
    max: 2.0,
    step: 0.01,
    format: (v) => v.toFixed(2),
  },
  {
    key: 'refractionDepth',
    label: 'Refraction Depth',
    min: 0,
    max: 50,
    step: 1,
    format: (v) => `${v.toFixed(0)} px`,
  },
  {
    key: 'bevelWidth',
    label: 'Bevel Concavity Width',
    min: 8,
    max: 34,
    step: 1,
    format: (v) => `${v.toFixed(0)} px`,
  },
  {
    key: 'bevelPower',
    label: 'Meniscus Curvature',
    min: 1.4,
    max: 4.0,
    step: 0.1,
    format: (v) => v.toFixed(1),
  },
  {
    key: 'dispersion',
    label: 'RGB Dispersion',
    min: 0,
    max: 0.14,
    step: 0.004,
    format: (v) => v.toFixed(3),
  },
  {
    key: 'blurRadius',
    label: 'Optical Blur',
    min: 0,
    max: 12,
    step: 0.2,
    format: (v) => `${v.toFixed(1)} px`,
  },
  {
    key: 'specularIntensity',
    label: 'Specular Rim Gloss',
    min: 0,
    max: 1.8,
    step: 0.05,
    format: (v) => `${Math.round(v * 100)}%`,
  },
  {
    key: 'saturation',
    label: 'Color Vibrancy',
    min: 0.85,
    max: 1.65,
    step: 0.02,
    format: (v) => `${Math.round(v * 100)}%`,
  },
  {
    key: 'tintOpacity',
    label: 'Glass Crystal Tint',
    min: 0,
    max: 0.28,
    step: 0.005,
    format: (v) => `${Math.round(v * 100)}%`,
  },
  {
    key: 'magnification',
    label: 'Hover Magnification',
    min: 0,
    max: 1,
    step: 0.05,
    format: (v) => `${Math.round(v * 100)}%`,
  },
];

export const OpticsInspector: React.FC<OpticsInspectorProps> = ({
  open,
  onClose,
  optics,
  onChangeOptics,
  activePreset,
  onSelectPreset,
}) => {
  if (!open) return null;

  return (
    <aside
      aria-label="Liquid Glass Optics Inspector"
      className="fixed top-12 right-4 z-30 flex max-h-[calc(100vh-140px)] w-[300px] flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#101320]/92 text-white shadow-[0_24px_60px_rgba(0,0,0,0.6)]"
    >
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <h2 className="font-display text-[13px] font-semibold text-white">
          Liquid Glass Optics
        </h2>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onChangeOptics(TAHOE_EXACT_OPTICS)}
            className="flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-white/75 transition-colors hover:bg-white/10 hover:text-white"
            title="Reset to calibrated macOS Tahoe values"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Optics Inspector"
            className="flex h-6 w-6 items-center justify-center rounded-md text-white/65 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="overflow-y-auto px-4 py-3.5 space-y-4">
        {/* Mobile/tablet scene switcher inside inspector */}
        <div className="lg:hidden space-y-1.5">
          <label
            htmlFor="inspector-scene-select"
            className="block text-[11.5px] font-medium text-white/75"
          >
            Scene Preset
          </label>
          <select
            id="inspector-scene-select"
            value={activePreset}
            onChange={(e) => onSelectPreset(e.target.value as ScenePresetId)}
            className="w-full rounded-lg border border-white/15 bg-white/[0.06] px-2.5 py-1.5 text-[12px] text-white outline-none focus:border-white/40"
          >
            {SCENE_PRESETS.map((p) => (
              <option key={p.id} value={p.id} className="bg-[#101320] text-white">
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-3">
          {SLIDER_CONTROLS.map((ctrl) => {
            const value = optics[ctrl.key];
            const inputId = `optics-${ctrl.key}`;
            return (
              <div key={ctrl.key} className="space-y-1">
                <div className="flex items-center justify-between text-[11.5px]">
                  <label htmlFor={inputId} className="text-white/80">
                    {ctrl.label}
                  </label>
                  <span className="font-mono-tabular text-[11px] text-white/60">
                    {ctrl.format(value)}
                  </span>
                </div>
                <input
                  id={inputId}
                  type="range"
                  min={ctrl.min}
                  max={ctrl.max}
                  step={ctrl.step}
                  value={value}
                  onChange={(e) =>
                    onChangeOptics({
                      ...optics,
                      [ctrl.key]: parseFloat(e.target.value),
                    })
                  }
                  className="glass-slider w-full"
                />
              </div>
            );
          })}
        </div>

        <p className="border-t border-white/10 pt-2.5 text-[11px] leading-relaxed text-white/55">
          Drag the Finder window, Spotify window, yellow tractor, or the Dock itself to inspect live Snell refraction across high-contrast edges.
        </p>
      </div>
    </aside>
  );
};
