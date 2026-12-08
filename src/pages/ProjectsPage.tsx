import { Copy, FolderOpen, Trash2 } from 'lucide-react';
import { useCustomSpaceStore } from '../features/custom-spaces/store/useCustomSpaceStore';
import { formatLength } from '../features/custom-spaces/utils/units';
import { useTileStore } from '../store/useTileStore';

export function ProjectsPage() {
  const savedProjects = useTileStore((s) => s.savedProjects);
  const openSavedProject = useTileStore((s) => s.openSavedProject);
  const deleteSavedProject = useTileStore((s) => s.deleteSavedProject);
  const setActiveTab = useTileStore((s) => s.setActiveTab);

  const customProjects = useCustomSpaceStore((s) => s.savedProjects);
  const openSavedCustomProject = useCustomSpaceStore((s) => s.openSavedCustomProject);
  const duplicateSavedProject = useCustomSpaceStore((s) => s.duplicateSavedProject);
  const deleteSavedCustomProject = useCustomSpaceStore((s) => s.deleteSavedCustomProject);

  const hasAny = savedProjects.length > 0 || customProjects.length > 0;

  return (
    <section className="mx-auto max-w-5xl px-4 py-6 pb-24 sm:px-6">
      <div className="mb-5">
        <h1 className="text-lg font-semibold text-ink sm:text-2xl">My Projects</h1>
        <p className="mt-1 text-xs text-ink-muted sm:text-sm">
          Saved room designs on this device. Tap any project to reopen and edit tiles.
        </p>
      </div>

      {!hasAny ? (
        <div className="rounded-card border border-border bg-surface-elevated p-8 text-center shadow-sm">
          <p className="text-sm font-medium text-ink">No saved projects yet</p>
          <p className="mt-1 text-xs text-ink-muted">
            Open any room or Create your own spaces from Home and tap Save to store your design.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {customProjects.length > 0 && (
            <div>
              <h2 className="mb-3 text-sm font-semibold text-ink">
                Custom Spaces ({customProjects.length})
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {customProjects.map((cp) => (
                  <article
                    key={cp.id}
                    data-testid={`saved-custom-project-${cp.id}`}
                    className="flex flex-col justify-between rounded-card border border-border bg-surface-elevated p-4 shadow-sm"
                  >
                    <div>
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-brand">
                        {cp.spaceType}
                      </span>
                      <h3 className="text-sm font-semibold text-ink sm:text-base">{cp.name}</h3>
                      <p className="mt-1 text-xs text-ink-muted">
                        {formatLength(cp.roomGeometry.widthM, cp.measurementUnit)} ×{' '}
                        {formatLength(cp.roomGeometry.lengthM, cp.measurementUnit)} • Updated{' '}
                        {new Date(cp.updatedAt).toLocaleString()}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('home');
                          openSavedCustomProject(cp.id);
                        }}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand px-3 py-2 text-xs font-medium text-white hover:bg-brand-hover"
                      >
                        <FolderOpen className="h-4 w-4" />
                        <span>Reopen</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicateSavedProject(cp.id)}
                        aria-label={`Duplicate ${cp.name}`}
                        className="inline-flex items-center justify-center rounded-xl border border-border bg-surface px-2.5 py-2 text-xs text-ink-muted hover:text-ink"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteSavedCustomProject(cp.id)}
                        aria-label={`Delete ${cp.name}`}
                        className="inline-flex items-center justify-center rounded-xl border border-border bg-surface px-2.5 py-2 text-xs text-ink-muted hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {savedProjects.length > 0 && (
            <div>
              <h2 className="mb-3 text-sm font-semibold text-ink">
                Template Designs ({savedProjects.length})
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {savedProjects.map((project) => (
                  <article
                    key={project.id}
                    data-testid={`saved-project-${project.id}`}
                    className="flex flex-col justify-between rounded-card border border-border bg-surface-elevated p-4 shadow-sm"
                  >
                    <div>
                      <h2 className="text-sm font-semibold text-ink sm:text-base">{project.name}</h2>
                      <p className="mt-1 text-xs text-ink-muted">
                        Updated {new Date(project.updatedAt).toLocaleString()}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openSavedProject(project.id)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand px-3 py-2 text-xs font-medium text-white hover:bg-brand-hover"
                      >
                        <FolderOpen className="h-4 w-4" />
                        <span>Reopen</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteSavedProject(project.id)}
                        aria-label={`Delete ${project.name}`}
                        data-testid={`delete-project-${project.id}`}
                        className="inline-flex items-center justify-center rounded-xl border border-border bg-surface px-3 py-2 text-xs text-ink-muted hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
