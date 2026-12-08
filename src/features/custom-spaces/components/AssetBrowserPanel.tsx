import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Box,
  Search,
  Sparkles,
} from 'lucide-react';
import { formatAssetTitle } from '../engine/assetPlacement';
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
      className="flex h-20 w-full items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-slate-100 to-slate-200"
    >
      {src ? (
        <img
          src={src}
          alt={formatAssetTitle(asset.id)}
          className="h-full w-full object-contain p-1 drop-shadow-[0_2px_4px_rgba(15,23,42,0.28)] transition-transform duration-150 group-hover:scale-105"
          draggable={false}
        />
      ) : (
        <Box className="h-6 w-6 text-slate-400" />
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
  const addAssetFromLibrary = useCustomSpaceStore((s) => s.addAssetFromLibrary);
  const applyRecommendedAssets = useCustomSpaceStore((s) => s.applyRecommendedAssets);

  const [setFilter, setSetFilter] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [query, setQuery] = useState('');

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

          <div
            className="grid max-h-80 grid-cols-2 gap-2 overflow-y-auto pr-0.5"
            data-testid="asset-items-grid"
          >
            {filteredAssets.slice(0, 60).map((asset) => (
              <button
                key={asset.id}
                type="button"
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('application/varmora-asset', JSON.stringify(asset));
                  e.dataTransfer.effectAllowed = 'copy';
                }}
                onClick={() => addAssetFromLibrary(asset)}
                title={`Add or drag ${formatAssetTitle(asset.id)}`}
                data-testid={`add-asset-${asset.id}`}
                className="group flex cursor-grab flex-col items-center justify-between gap-1.5 rounded-xl border border-slate-200 bg-white p-2 text-center shadow-sm transition-all hover:border-brand hover:shadow active:cursor-grabbing"
              >
                <AssetThumbnail asset={asset} />
                <span className="line-clamp-2 w-full text-[11px] font-medium leading-tight text-neutral-700">
                  {formatAssetTitle(asset.id)}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
