import { useState } from 'react';
import { FolderOpen, Layers, Sparkles, Trash2, Wand2 } from 'lucide-react';
import { SPACE_PRESETS } from '../constants/spaces';
import { useCustomSpaceStore } from '../store/useCustomSpaceStore';
import type { SpaceCategory } from '../types';
import { formatLength } from '../utils/units';
import { DesignWithAIModal } from './DesignWithAIModal';

export function SpaceSelectionStep({
  onSelectCategory,
  onBackHome,
}: {
  onSelectCategory: (cat: SpaceCategory) => void;
  onBackHome: () => void;
}) {
  const savedProjects = useCustomSpaceStore((s) => s.savedProjects);
  const openSavedCustomProject = useCustomSpaceStore((s) => s.openSavedCustomProject);
  const deleteSavedCustomProject = useCustomSpaceStore((s) => s.deleteSavedCustomProject);
  const [aiOpen, setAiOpen] = useState(false);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-brand">
            <Sparkles className="h-3.5 w-3.5" />
            Create Your Own Spaces
          </div>
          <h1 className="mt-1.5 text-xl font-semibold tracking-tight text-ink sm:text-2xl">
            Step 1 — Select Space Type
          </h1>
          <p className="mt-1 text-xs text-ink-muted sm:text-sm">
            Choose any interior or exterior space. You can customize dimensions, tiles, and 3D assets from any category.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAiOpen(true)}
            data-testid="design-with-ai-btn"
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-black shadow-sm hover:bg-amber-400 transition"
          >
            <Wand2 className="h-4 w-4" />
            Design with AI
          </button>
          <button
            type="button"
            onClick={onBackHome}
            data-testid="custom-space-back-home"
            className="rounded-xl border border-border bg-surface-elevated px-3.5 py-2 text-xs font-medium text-ink shadow-sm hover:bg-surface-muted"
          >
            Back to Home
          </button>
        </div>
      </div>

      <DesignWithAIModal open={aiOpen} onClose={() => setAiOpen(false)} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {SPACE_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => onSelectCategory(preset.id)}
            data-testid={`select-space-${preset.id}`}
            className="group flex flex-col justify-between rounded-2xl border border-border bg-surface-elevated p-4 text-left shadow-sm transition-all hover:border-brand/50 hover:shadow-md active:scale-[0.98]"
          >
            <div>
              <div
                className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-sm"
                style={{ backgroundColor: preset.accentColor }}
              >
                <Layers className="h-5 w-5" />
              </div>
              <h2 className="text-sm font-semibold text-ink group-hover:text-brand">
                {preset.title}
              </h2>
              <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-ink-muted">
                {preset.subtitle}
              </p>
            </div>
            <div className="mt-3 border-t border-border/60 pt-2 text-[10px] font-medium text-ink-muted">
              Default: {formatLength(preset.defaultDimensionsM.width, 'ft_in')} ×{' '}
              {formatLength(preset.defaultDimensionsM.length, 'ft_in')}
            </div>
          </button>
        ))}
      </div>

      {savedProjects.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-3 text-sm font-semibold text-ink sm:text-base">
            Saved Custom Spaces ({savedProjects.length})
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {savedProjects.map((proj) => (
              <div
                key={proj.id}
                className="flex items-center justify-between rounded-xl border border-border bg-surface-elevated p-3.5 shadow-sm"
              >
                <div className="min-w-0 pr-2">
                  <p className="truncate text-sm font-semibold text-ink">{proj.name}</p>
                  <p className="text-[11px] text-ink-muted">
                    {proj.spaceType} •{' '}
                    {formatLength(proj.roomGeometry.widthM, proj.measurementUnit)} ×{' '}
                    {formatLength(proj.roomGeometry.lengthM, proj.measurementUnit)}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openSavedCustomProject(proj.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-brand px-2.5 py-1.5 text-xs font-medium text-white hover:bg-brand-hover"
                  >
                    <FolderOpen className="h-3.5 w-3.5" />
                    Open
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteSavedCustomProject(proj.id)}
                    aria-label={`Delete ${proj.name}`}
                    className="rounded-lg border border-border p-1.5 text-ink-muted hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
