import { FolderKanban, Home, Image as ImageIcon, LayoutGrid, Video } from 'lucide-react';
import { useTileStore } from '../../store/useTileStore';
import type { AppTab } from '../../types/navigation';

const TABS: { id: AppTab; label: string; Icon: typeof Home }[] = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'projects', label: 'Projects', Icon: FolderKanban },
  { id: 'videos', label: 'Videos', Icon: Video },
  { id: 'templates', label: 'Templates', Icon: LayoutGrid },
  { id: 'renders', label: 'Renders', Icon: ImageIcon },
];

export function BottomTabBar() {
  const activeTab = useTileStore((s) => s.activeTab);
  const setActiveTab = useTileStore((s) => s.setActiveTab);

  return (
    <nav
      aria-label="Primary navigation"
      className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface-elevated/95 backdrop-blur"
    >
      <div className="mx-auto flex max-w-4xl items-center justify-around px-2 py-1.5">
        {TABS.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-[48px] min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? 'bg-brand-soft text-ink'
                  : 'text-ink-muted hover:bg-surface-muted hover:text-ink'
              }`}
            >
              <Icon className="h-5 w-5" strokeWidth={active ? 2.2 : 1.75} />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
