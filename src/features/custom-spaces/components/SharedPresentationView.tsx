import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Camera, RotateCw } from 'lucide-react';
import { useTileStore } from '../../../store/useTileStore';
import { useCustomSpaceStore } from '../store/useCustomSpaceStore';
import type { CustomSpaceCanvasHandle } from '../three/CustomSpaceCanvas';
import { formatLength } from '../utils/units';

const CustomSpaceCanvas = lazy(() =>
  import('../three/CustomSpaceCanvas').then((m) => ({ default: m.CustomSpaceCanvas }))
);

export function SharedPresentationView({
  shareId,
  onExit,
}: {
  shareId: string;
  onExit: () => void;
}) {
  const getProjectByShareId = useCustomSpaceStore((s) => s.getProjectByShareId);
  const catalogue = useTileStore((s) => s.catalogue);
  const loadCatalogue = useTileStore((s) => s.loadCatalogue);
  const canvasRef = useRef<CustomSpaceCanvasHandle | null>(null);
  const [spin360, setSpin360] = useState(false);

  useEffect(() => {
    void loadCatalogue();
  }, [loadCatalogue]);

  const project = getProjectByShareId(shareId);

  if (!project || project.sharingSettings.revoked) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-surface px-4 text-center">
        <h1 className="text-lg font-semibold text-ink">
          {project?.sharingSettings.revoked
            ? 'This design link has been revoked'
            : 'Shared design not found'}
        </h1>
        <p className="mt-1 text-xs text-ink-muted">
          Ask your Varmora showroom designer for an updated presentation link.
        </p>
        <button
          type="button"
          onClick={onExit}
          className="mt-4 rounded-xl bg-brand px-4 py-2 text-xs font-medium text-white"
        >
          Open Varmora 3D Experience
        </button>
      </div>
    );
  }

  const displayProject = spin360
    ? { ...project, camera: { ...project.camera, preset: '360' as const } }
    : project;

  const uniqueTileIds = Array.from(
    new Set(Object.values(project.tileAssignments).map((a) => a.productId))
  );

  return (
    <div className="flex min-h-screen flex-col bg-surface" data-testid="shared-presentation-view">
      <header className="flex items-center justify-between border-b border-border bg-surface-elevated px-4 py-3">
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-wide text-brand">
            Varmora 3D Presentation
          </span>
          <h1 className="text-sm font-semibold text-ink sm:text-base">{project.name}</h1>
          <p className="text-[11px] text-ink-muted">
            {project.spaceType} •{' '}
            {formatLength(project.roomGeometry.widthM, project.measurementUnit)} ×{' '}
            {formatLength(project.roomGeometry.lengthM, project.measurementUnit)} ×{' '}
            {formatLength(project.roomGeometry.heightM, project.measurementUnit)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSpin360((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-medium ${
              spin360 ? 'border-brand bg-brand text-white' : 'border-border bg-surface text-ink'
            }`}
          >
            <RotateCw className="h-3.5 w-3.5" /> 360°
          </button>
          <button
            type="button"
            onClick={async () => {
              const url = await canvasRef.current?.captureSnapshot(1920, 1080);
              if (!url) return;
              const a = document.createElement('a');
              a.href = url;
              a.download = `${project.name}.png`;
              a.click();
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink"
          >
            <Camera className="h-3.5 w-3.5" /> Snapshot
          </button>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1 rounded-xl bg-brand px-3 py-1.5 text-xs font-medium text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Designer
          </button>
        </div>
      </header>

      <div className="grid flex-1 grid-cols-1 lg:grid-cols-4">
        <div className="h-[55vh] lg:col-span-3 lg:h-[calc(100vh-65px)]">
          <Suspense
            fallback={
              <div className="flex h-full items-center justify-center text-xs text-ink-muted">
                Loading 3D presentation…
              </div>
            }
          >
            <CustomSpaceCanvas
              ref={canvasRef}
              project={displayProject}
              catalogue={catalogue}
              selectedSurfaceId={null}
              selectedAssetInstanceId={null}
              onSelectSurface={() => {}}
              onSelectAsset={() => {}}
            />
          </Suspense>
        </div>

        <aside className="space-y-4 border-t border-border bg-surface-elevated p-4 lg:border-l lg:border-t-0">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Selected Varmora Tiles ({uniqueTileIds.length})
            </h2>
            <div className="mt-2 space-y-2">
              {uniqueTileIds.map((tid) => {
                const tile = catalogue.find((t) => t.id === tid);
                return (
                  <div
                    key={tid}
                    className="flex items-center gap-2.5 rounded-xl border border-border bg-surface p-2"
                  >
                    {tile?.thumbnailUrl && (
                      <img
                        src={tile.thumbnailUrl}
                        alt={tile.name}
                        className="h-10 w-10 rounded-lg object-cover"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-ink">
                        {tile?.name ?? tid}
                      </p>
                      <p className="text-[10px] text-ink-muted">
                        {tile?.collection} • {tile?.sizeMm[0]}×{tile?.sizeMm[1]} mm • {tile?.finish}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {project.assets.length > 0 && (
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Furniture & Fittings ({project.assets.length})
              </h2>
              <ul className="mt-2 space-y-1 text-xs text-ink">
                {project.assets.map((a) => (
                  <li key={a.instanceId} className="rounded bg-surface px-2.5 py-1">
                    {a.name}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
