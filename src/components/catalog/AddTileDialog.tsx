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
      <div className="w-full max-w-sm rounded-card border border-border bg-surface-elevated p-5 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-semibold text-ink">Add New Tile</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add tile dialog"
            className="inline-flex items-center justify-center rounded-full p-2 text-ink-muted hover:bg-surface-muted hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={processing}
              onClick={() => cameraInputRef.current?.click()}
              data-testid="add-tile-camera-btn"
              className="flex flex-col items-center justify-center gap-2.5 rounded-xl border border-blue-200 bg-gradient-to-br from-blue-500 to-indigo-600 p-5 text-sm font-semibold text-white shadow-md transition-all hover:from-blue-600 hover:to-indigo-700 hover:shadow-lg active:scale-[0.98] disabled:opacity-60"
            >
              <Camera className="h-7 w-7 text-white" />
              <span>Camera</span>
            </button>

            <button
              type="button"
              disabled={processing}
              onClick={() => galleryInputRef.current?.click()}
              data-testid="add-tile-gallery-btn"
              className="flex flex-col items-center justify-center gap-2.5 rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-500 to-teal-600 p-5 text-sm font-semibold text-white shadow-md transition-all hover:from-emerald-600 hover:to-teal-700 hover:shadow-lg active:scale-[0.98] disabled:opacity-60"
            >
              <ImageIcon className="h-7 w-7 text-white" />
              <span>Gallery</span>
            </button>

            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                void handleFileSelected(e.target.files?.[0]);
                e.currentTarget.value = '';
              }}
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                void handleFileSelected(e.target.files?.[0]);
                e.currentTarget.value = '';
              }}
            />
          </div>

          {processing && (
            <p className="text-center text-xs font-medium text-ink-muted">
              Processing tile image…
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
