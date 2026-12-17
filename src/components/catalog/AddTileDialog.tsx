import { useRef, useState } from 'react';
import { Camera, Image as ImageIcon, X } from 'lucide-react';
import { useTileStore } from '../../store/useTileStore';

interface AddTileDialogProps {
  open: boolean;
  onClose: () => void;
}

async function resizeTileImage(
  file: File
): Promise<{ albedoUrl: string; thumbnailUrl: string }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = dataUrl;
  });

  const renderScaled = (maxW: number, maxH: number, quality: number) => {
    const scale = Math.min(1, maxW / img.width, maxH / img.height);
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx?.drawImage(img, 0, 0, w, h);
    return canvas.toDataURL('image/jpeg', quality);
  };

  return {
    albedoUrl: renderScaled(1024, 2048, 0.85),
    thumbnailUrl: renderScaled(256, 256, 0.8),
  };
}

export function AddTileDialog({ open, onClose }: AddTileDialogProps) {
  const addCustomTile = useTileStore((s) => s.addCustomTile);
  const applyTileToSurface = useTileStore((s) => s.applyTileToSurface);
  const selectedSurface = useTileStore((s) => s.selectedSurface);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const [processing, setProcessing] = useState(false);

  if (!open) return null;

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setProcessing(true);
    try {
      const { albedoUrl, thumbnailUrl } = await resizeTileImage(file);
      const tileName =
        file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Custom Tile';

      const tile = addCustomTile({
        name: tileName,
        collection: 'Uploaded',
        company: 'Custom',
        sizeMm: [600, 1200],
        finish: 'glossy',
        albedoUrl,
        thumbnailUrl,
        baseColorHex: '#e5e2dc',
      });

      applyTileToSurface(selectedSurface, tile);
      onClose();
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Add New Tiles"
      data-testid="add-tile-dialog"
    >
      <div className="w-full max-w-md rounded-card border border-border bg-surface-elevated p-5 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-semibold text-ink">Add New Tile</h3>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close add tile dialog"
            className="inline-flex items-center justify-center rounded-full p-2 text-ink-muted hover:bg-surface-muted hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* Camera or Gallery Choice */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              data-testid="add-tile-camera-btn"
              className="flex flex-col items-center justify-center gap-2 rounded-xl border border-border bg-surface p-4 text-xs font-medium text-ink transition-colors hover:border-brand hover:bg-brand-soft"
            >
              <Camera className="h-6 w-6 text-brand" />
              <span>Camera</span>
            </button>

            <button
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              data-testid="add-tile-gallery-btn"
              className="flex flex-col items-center justify-center gap-2 rounded-xl border border-border bg-surface p-4 text-xs font-medium text-ink transition-colors hover:border-brand hover:bg-brand-soft"
            >
              <ImageIcon className="h-6 w-6 text-brand" />
              <span>Gallery</span>
            </button>

            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => handleFileSelected(e.target.files?.[0])}
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              data-testid="add-tile-file-input"
              className="hidden"
              onChange={(e) => handleFileSelected(e.target.files?.[0])}
            />
          </div>

          {processing && (
            <p className="text-center text-xs text-ink-muted">Preparing tile texture…</p>
          )}

          {previewUrl && (
            <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-2.5">
              <img
                src={previewUrl}
                alt="Selected tile preview"
                className="h-16 w-16 rounded-lg object-cover"
              />
              <div className="text-xs text-ink-muted">
                Ready to add &amp; apply to{' '}
                <strong className="text-ink">{selectedSurface.replace('_', ' ')}</strong>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <label className="col-span-2 flex flex-col gap-1 text-xs font-medium text-ink-muted">
              <span>Tile Name</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Florica Ivory"
                className="min-h-[42px] rounded-xl border border-border bg-surface px-3 text-sm text-ink"
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium text-ink-muted">
              <span>Size</span>
              <select
                value={sizeIdx}
                onChange={(e) => setSizeIdx(Number(e.target.value))}
                className="min-h-[42px] rounded-xl border border-border bg-surface px-2.5 text-xs font-medium text-ink"
              >
                {SIZE_OPTIONS.map((opt, idx) => (
                  <option key={opt.label} value={idx}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium text-ink-muted">
              <span>Finish</span>
              <select
                value={finish}
                onChange={(e) => setFinish(e.target.value as TileFinish)}
                className="min-h-[42px] rounded-xl border border-border bg-surface px-2.5 text-xs font-medium text-ink"
              >
                <option value="glossy">Glossy</option>
                <option value="high_gloss">High gloss</option>
                <option value="matt">Matt</option>
              </select>
            </label>

            <label className="col-span-2 flex flex-col gap-1 text-xs font-medium text-ink-muted">
              <span>Company / Brand</span>
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Varmora"
                className="min-h-[42px] rounded-xl border border-border bg-surface px-3 text-sm text-ink"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={!albedoUrl || processing}
            data-testid="submit-new-tile-btn"
            className="w-full rounded-xl bg-brand py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            Add &amp; Apply Tile
          </button>
        </form>
      </div>
    </div>
  );
}
