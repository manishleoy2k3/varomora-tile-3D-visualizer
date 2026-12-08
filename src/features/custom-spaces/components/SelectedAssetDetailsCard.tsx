import { useState } from 'react';
import { Copy, Trash2, X } from 'lucide-react';
import { checkAssetCollisions, snapValue } from '../engine/assetPlacement';
import { useCustomSpaceStore } from '../store/useCustomSpaceStore';

export function SelectedAssetDetailsCard() {
  const project = useCustomSpaceStore((s) => s.activeProject);
  const selectedAssetInstanceId = useCustomSpaceStore((s) => s.selectedAssetInstanceId);
  const updateAssetTransform = useCustomSpaceStore((s) => s.updateAssetTransform);
  const duplicateAsset = useCustomSpaceStore((s) => s.duplicateAsset);
  const deleteAsset = useCustomSpaceStore((s) => s.deleteAsset);
  const selectAsset = useCustomSpaceStore((s) => s.selectAsset);

  const [snapIncrement, setSnapIncrement] = useState(0.05);

  if (!project || !selectedAssetInstanceId) return null;

  const selectedAsset = project.assets.find(
    (a) => a.instanceId === selectedAssetInstanceId
  );
  if (!selectedAsset) return null;

  const collisions = checkAssetCollisions(selectedAsset, project.assets);

  return (
    <div
      className="w-72 space-y-2.5 rounded-xl border border-brand/30 bg-surface-elevated/95 p-3 shadow-xl backdrop-blur-md sm:w-80"
      data-testid="selected-asset-controls"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-xs font-semibold text-ink">
          {selectedAsset.name}
        </span>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => duplicateAsset(selectedAsset.instanceId)}
            title="Duplicate"
            className="rounded border border-border bg-surface p-1 text-ink-muted hover:text-ink"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => deleteAsset(selectedAsset.instanceId)}
            title="Delete"
            data-testid="delete-selected-asset"
            className="rounded border border-border bg-surface p-1 text-ink-muted hover:text-red-600"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => selectAsset(null)}
            title="Close"
            className="rounded border border-border bg-surface p-1 text-ink-muted hover:text-ink"
          >
            <X className="h-3.5 w-3.5" />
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
          className="rounded border border-border bg-surface px-1.5 py-0.5 text-[10px]"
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
              className="w-full rounded border border-border bg-surface px-1.5 py-1 text-[11px]"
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
  );
}
