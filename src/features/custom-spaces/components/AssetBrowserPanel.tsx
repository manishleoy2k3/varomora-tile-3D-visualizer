import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Box,
  Copy,
  GripVertical,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  checkAssetCollisions,
  formatAssetTitle,
  snapValue,
} from '../engine/assetPlacement';
import {
  getCachedAssetThumbnail,
  renderAssetThumbnail,
} from '../engine/assetThumbnailRenderer';
import { useCustomSpaceStore } from '../store/useCustomSpaceStore';
import type { LibraryAsset } from '../types';
import { AssetCategoryIcon, getCategoryLabel } from './AssetCategoryIcon';

function AssetThumbnail({ asset }: { asset: LibraryAsset }) {
  const modelUrl = `/library/${asset.file}`;
  const [src, setSrc] = useState<string | null>(() => getCachedAssetThumbnail(modelUrl));
  const holderRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (src) return;
    const el = holderRef.current;
    if (!el) return;

    let cancelled = false;
    const startRender = () => {
      renderAssetThumbnail(modelUrl).then((url) => {
        if (!cancelled && url) setSrc(url);
      });
    };

    if (typeof IntersectionObserver !== 'undefined') {
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            observer.disconnect();
            startRender();
          }
        },
        { rootMargin: '80px' }
      );
      observer.observe(el);
      return () => {
        cancelled = true;
        observer.disconnect();
      };
    }

    startRender();
    return () => {
      cancelled = true;
    };
  }, [modelUrl, src]);

  return (
    <div
      ref={holderRef}
      className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-300 bg-gradient-to-br from-slate-200 to-slate-300 shadow-inner"
    >
      {src ? (
        <img
          src={src}
          alt={formatAssetTitle(asset.id)}
          className="h-full w-full object-contain p-0.5 drop-shadow-[0_2px_3px_rgba(15,23,42,0.35)]"
          draggable={false}
        />
      ) : (
        <Box className="h-5 w-5 text-slate-500" />
      )}
    </div>
  );
}

const ASSET_SETS = [
  { id: 'all', label: 'All' },
  { id: 'bathroom', label: 'Bathroom' },
  { id: 'bedroom', label: 'Bedroom' },
  { id: 'living', label: 'Living' },
  { id: 'kitchen', label: 'Kitchen' },
  { id: 'elevation', label: 'Exterior' },
  { id: 'balcony', label: 'Balcony' },
  { id: 'parking', label: 'Parking' },
  { id: 'openings', label: 'Openings' },
];

export function AssetBrowserPanel() {
  const project = useCustomSpaceStore((s) => s.activeProject);
  const assetLibrary = useCustomSpaceStore((s) => s.assetLibrary);
  const assetLibraryLoading = useCustomSpaceStore((s) => s.assetLibraryLoading);
  const selectedAssetInstanceId = useCustomSpaceStore((s) => s.selectedAssetInstanceId);
  const addAssetFromLibrary = useCustomSpaceStore((s) => s.addAssetFromLibrary);
  const updateAssetTransform = useCustomSpaceStore((s) => s.updateAssetTransform);
  const duplicateAsset = useCustomSpaceStore((s) => s.duplicateAsset);
  const deleteAsset = useCustomSpaceStore((s) => s.deleteAsset);
  const applyRecommendedAssets = useCustomSpaceStore((s) => s.applyRecommendedAssets);

  const [setFilter, setSetFilter] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [snapIncrement, setSnapIncrement] = useState(0.05);

  const setFilteredAssets = useMemo(() => {
    return assetLibrary.filter((a) => setFilter === 'all' || a.set === setFilter);
  }, [assetLibrary, setFilter]);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const a of setFilteredAssets) {
      counts.set(a.category, (counts.get(a.category) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([category, count]) => ({
        category,
        label: getCategoryLabel(category),
        count,
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [setFilteredAssets]);

  const filteredAssets = useMemo(() => {
    const q = query.trim().toLowerCase();
    return setFilteredAssets.filter((a) => {
      if (!q && selectedCategory && a.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        a.id.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        getCategoryLabel(a.category).toLowerCase().includes(q) ||
        a.set.toLowerCase().includes(q)
      );
    });
  }, [setFilteredAssets, selectedCategory, query]);

  const showCategoryGrid = !query.trim() && !selectedCategory;

  if (!project) return null;

  const selectedAsset = project.assets.find(
    (a) => a.instanceId === selectedAssetInstanceId
  );
  const collisions = selectedAsset
    ? checkAssetCollisions(selectedAsset, project.assets)
    : [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
          3D Asset Library ({filteredAssets.length})
        </span>
        <button
          type="button"
          onClick={applyRecommendedAssets}
          data-testid="apply-recommended-assets"
          className="inline-flex items-center gap-1 rounded-lg bg-brand/10 px-2.5 py-1 text-[11px] font-semibold text-brand hover:bg-brand/20"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Smart Layout
        </button>
      </div>

      {/* Search & Set Filter */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-ink-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Objects here…"
            data-testid="asset-search-input"
            className="w-full rounded-lg border border-border bg-surface py-1.5 pl-8 pr-2.5 text-xs text-ink focus:border-brand focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1">
          {ASSET_SETS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setSetFilter(s.id);
                setSelectedCategory(null);
              }}
              className={`rounded-md border px-2 py-0.5 text-[10px] font-medium ${
                setFilter === s.id
                  ? 'border-brand bg-brand text-white'
                  : 'border-border bg-surface text-ink'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Category Grid OR Filtered 3D Assets */}
      {assetLibraryLoading ? (
        <p className="py-6 text-center text-xs text-ink-muted">Loading 3D asset library…</p>
      ) : showCategoryGrid ? (
        <div
          className="grid max-h-80 grid-cols-2 gap-2 overflow-y-auto pr-0.5"
          data-testid="asset-category-grid"
        >
          {categories.map((cat) => (
            <button
              key={cat.category}
              type="button"
              onClick={() => setSelectedCategory(cat.category)}
              data-testid={`asset-category-${cat.category}`}
              className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2 py-3 text-center shadow-sm transition-all hover:border-brand hover:shadow"
            >
              <AssetCategoryIcon category={cat.category} className="h-12 w-12 text-neutral-900" />
              <span className="text-[11px] font-medium text-neutral-700">
                {cat.label}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {selectedCategory && !query.trim() && (
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setSelectedCategory(null)}
                data-testid="back-to-categories-btn"
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2 py-1 text-[11px] font-medium text-ink hover:bg-surface-muted"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Categories
              </button>
              <span className="text-xs font-semibold text-ink">
                {getCategoryLabel(selectedCategory)} ({filteredAssets.length})
              </span>
            </div>
          )}

          <div className="max-h-72 space-y-1.5 overflow-y-auto pr-0.5">
            {filteredAssets.slice(0, 60).map((asset) => (
              <div
                key={asset.id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('application/varmora-asset', JSON.stringify(asset));
                  e.dataTransfer.effectAllowed = 'copy';
                }}
                title="Drag onto 3D space or click Add"
                data-testid={`asset-card-${asset.id}`}
                className="flex cursor-grab items-center justify-between gap-2 rounded-lg border border-border bg-surface px-2 py-1.5 transition-colors hover:border-brand/50 active:cursor-grabbing"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <GripVertical className="h-3.5 w-3.5 shrink-0 text-ink-muted/60" />
                  <AssetThumbnail asset={asset} />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-ink">
                      {formatAssetTitle(asset.id)}
                    </p>
                    <p className="truncate text-[10px] text-ink-muted">
                      {asset.set} • {asset.category} • {asset.size_m[0].toFixed(2)}×
                      {asset.size_m[2].toFixed(2)}m
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => addAssetFromLibrary(asset)}
                  data-testid={`add-asset-${asset.id}`}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-brand px-2.5 py-1 text-[11px] font-medium text-white hover:bg-brand-hover"
                >
                  <Plus className="h-3 w-3" /> Add
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Selected Asset Transform Controls */}
      {selectedAsset && (
        <div
          className="space-y-2.5 rounded-xl border border-brand/30 bg-surface p-3"
          data-testid="selected-asset-controls"
        >
          <div className="flex items-center justify-between">
            <span className="truncate text-xs font-semibold text-ink">
              {selectedAsset.name}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => duplicateAsset(selectedAsset.instanceId)}
                title="Duplicate"
                className="rounded border border-border p-1 text-ink-muted hover:text-ink"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => deleteAsset(selectedAsset.instanceId)}
                title="Delete"
                data-testid="delete-selected-asset"
                className="rounded border border-border p-1 text-ink-muted hover:text-red-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {collisions.length > 0 && (
            <p className="rounded bg-amber-50 px-2 py-1 text-[10px] font-medium text-amber-800">
              Overlaps with {collisions.map((c) => c.name).join(', ')}
            </p>
          )}

          <div className="flex items-center justify-between text-[10px] text-ink-muted">
            <span>Grid Snap</span>
            <select
              value={snapIncrement}
              onChange={(e) => setSnapIncrement(Number(e.target.value))}
              className="rounded border border-border bg-surface-elevated px-1.5 py-0.5 text-[10px]"
            >
              <option value={0}>Off</option>
              <option value={0.05}>5 cm</option>
              <option value={0.1}>10 cm</option>
              <option value={0.25}>25 cm</option>
            </select>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {(['X', 'Y', 'Z'] as const).map((axis, idx) => (
              <div key={axis}>
                <label className="block text-[10px] text-ink-muted">{axis} (m)</label>
                <input
                  type="number"
                  step="0.05"
                  value={Number(selectedAsset.position[idx].toFixed(2))}
                  onChange={(e) => {
                    const nextPos = [...selectedAsset.position] as [number, number, number];
                    nextPos[idx] = snapValue(Number(e.target.value) || 0, snapIncrement);
                    updateAssetTransform(selectedAsset.instanceId, { position: nextPos });
                  }}
                  className="w-full rounded border border-border bg-surface-elevated px-1.5 py-1 text-[11px]"
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] text-ink-muted">
                Rotate ({Math.round((selectedAsset.rotation[1] * 180) / Math.PI)}°)
              </label>
              <input
                type="range"
                min={-180}
                max={180}
                step={15}
                value={Math.round((selectedAsset.rotation[1] * 180) / Math.PI)}
                onChange={(e) => {
                  const rad = (Number(e.target.value) * Math.PI) / 180;
                  updateAssetTransform(selectedAsset.instanceId, { rotation: [0, rad, 0] });
                }}
                className="w-full accent-brand"
              />
            </div>
            <div>
              <label className="block text-[10px] text-ink-muted">
                Scale ({selectedAsset.scale[0].toFixed(2)}×)
              </label>
              <input
                type="range"
                min={0.6}
                max={1.5}
                step={0.05}
                value={selectedAsset.scale[0]}
                onChange={(e) => {
                  const s = Number(e.target.value);
                  updateAssetTransform(selectedAsset.instanceId, { scale: [s, s, s] });
                }}
                className="w-full accent-brand"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
