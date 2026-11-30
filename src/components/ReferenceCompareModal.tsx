import React, { useState } from 'react';
import { X } from 'lucide-react';
import { ScenePresetId } from '../scene/desktopRenderer';

interface ReferenceCompareModalProps {
  open: boolean;
  onClose: () => void;
  onSyncPreset: (preset: ScenePresetId) => void;
}

const REFERENCE_SHOTS: Array<{
  id: string;
  label: string;
  src: string;
  preset: ScenePresetId;
}> = [
  {
    id: 'ref-6',
    label: 'Ref #6 · Tractor Refraction Close-Up',
    src: '/assets/aistudio/image_149001d4.png',
    preset: 'tractor-pass',
  },
  {
    id: 'ref-1',
    label: 'Ref #1 · Left Bevel & Snowplow',
    src: '/assets/aistudio/image_5659f4a7.png',
    preset: 'tractor-pass',
  },
  {
    id: 'ref-2',
    label: 'Ref #2 · Finder & Spotify Full Dock',
    src: '/assets/aistudio/image_451071b7.png',
    preset: 'finder-spotify',
  },
  {
    id: 'ref-3',
    label: 'Ref #3 · Snow Peak Top Rim Bend',
    src: '/assets/aistudio/image_f6bc5b06.png',
    preset: 'snow-peak',
  },
  {
    id: 'ref-4',
    label: 'Ref #4 · White Christmas Edge',
    src: '/assets/aistudio/image_7ba35af8.png',
    preset: 'finder-spotify',
  },
  {
    id: 'ref-5',
    label: 'Ref #5 · Tractor Entering Left Curve',
    src: '/assets/aistudio/image_5f7b0a43.png',
    preset: 'tractor-pass',
  },
];

export const ReferenceCompareModal: React.FC<ReferenceCompareModalProps> = ({
  open,
  onClose,
  onSyncPreset,
}) => {
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (!open) return null;

  const active = REFERENCE_SHOTS[selectedIndex];

  return (
    <section
      aria-label="Reference Comparison Overlay"
      className="fixed top-12 left-4 z-30 w-[min(460px,calc(100vw-32px))] overflow-hidden rounded-2xl border border-white/15 bg-[#0d101b]/94 text-white shadow-[0_24px_64px_rgba(0,0,0,0.68)]"
    >
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
        <div className="min-w-0">
          <h2 className="font-display text-[13px] font-semibold text-white truncate">
            Reference Comparison
          </h2>
          <p className="text-[11px] text-white/55 truncate">{active.label}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Reference Comparison"
          className="flex h-6 w-6 items-center justify-center rounded-md text-white/65 transition-colors hover:bg-white/10 hover:text-white shrink-0"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Reference Image Preview */}
      <div className="bg-black p-2">
        <img
          src={active.src}
          alt={active.label}
          referrerPolicy="no-referrer"
          className="h-[190px] w-full rounded-lg object-cover object-center"
        />
      </div>

      {/* Reference Shot Selector Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-t border-white/10 px-3 py-2.5">
        {REFERENCE_SHOTS.map((shot, idx) => {
          const isCurrent = idx === selectedIndex;
          return (
            <button
              key={shot.id}
              type="button"
              onClick={() => {
                setSelectedIndex(idx);
                onSyncPreset(shot.preset);
              }}
              className={`relative h-11 w-16 shrink-0 overflow-hidden rounded-md border transition-all ${
                isCurrent
                  ? 'border-white ring-1 ring-white/50 opacity-100'
                  : 'border-white/15 opacity-60 hover:opacity-95'
              }`}
              aria-label={`Inspect ${shot.label}`}
            >
              <img
                src={shot.src}
                alt=""
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </button>
          );
        })}
      </div>
    </section>
  );
};
