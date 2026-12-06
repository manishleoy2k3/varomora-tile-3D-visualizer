import { FolderOpen, Trash2 } from 'lucide-react';
import { useTileStore } from '../store/useTileStore';

export function ProjectsPage() {
  const savedProjects = useTileStore((s) => s.savedProjects);
  const openSavedProject = useTileStore((s) => s.openSavedProject);
  const deleteSavedProject = useTileStore((s) => s.deleteSavedProject);

  return (
    <section className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <div className="mb-5">
        <h1 className="text-lg font-semibold text-ink sm:text-2xl">My Projects</h1>
        <p className="mt-1 text-xs text-ink-muted sm:text-sm">
          Saved room designs on this device. Tap any project to reopen and edit tiles.
        </p>
      </div>

      {savedProjects.length === 0 ? (
        <div className="rounded-card border border-border bg-surface-elevated p-8 text-center shadow-sm">
          <p className="text-sm font-medium text-ink">No saved projects yet</p>
          <p className="mt-1 text-xs text-ink-muted">
            Open Bathroom from Home and tap Save to store your tile combination.
          </p>
        </div>
      ) : (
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
      )}
    </section>
  );
}
