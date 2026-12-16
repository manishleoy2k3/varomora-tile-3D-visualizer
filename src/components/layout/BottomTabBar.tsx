import { Camera, Clapperboard, FolderOpen, Home, LayoutTemplate } from 'lucide-react';
import { useTileStore } from '../../store/useTileStore';
import type { AppTab } from '../../types/navigation';

const TABS: {
  id: AppTab;
  label: string;
  Icon: typeof Home;
  iconColor: string;
  activeBg: string;
}[] = [
  {
    id: 'home',
    label: 'Home',
    Icon: Home,
    iconColor: 'text-sky-600',
    activeBg: 'bg-sky-100/90 text-sky-900',
  },
  {
    id: 'projects',
    label: 'Projects',
    Icon: FolderOpen,
    iconColor: 'text-amber-600',
    activeBg: 'bg-amber-100/90 text-amber-900',
  },
  {
    id: 'videos',
    label: 'Videos',
    Icon: Clapperboard,
    iconColor: 'text-rose-600',
    activeBg: 'bg-rose-100/90 text-rose-900',
  },
  {
    id: 'templates',
    label: 'Templates',
    Icon: LayoutTemplate,
    iconColor: 'text-violet-600',
    activeBg: 'bg-violet-100/90 text-violet-900',
  },
  {
    id: 'renders',
    label: 'Renders',
    Icon: Camera,
    iconColor: 'text-emerald-600',
    activeBg: 'bg-emerald-100/90 text-emerald-900',
  },
];

export function BottomTabBar() {
  const activeTab = useTileStore((s) => s.activeTab);
  const setActiveTab = useTileStore((s) => s.setActiveTab);

  return (
    <nav
      aria-label="Primary navigation"
      className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-slate-300/80 bg-slate-200/90 backdrop-blur"
    >
      <div className="mx-auto flex max-w-4xl items-center justify-around px-2 py-1.5">
        {TABS.map(({ id, label, Icon, iconColor, activeBg }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-[48px] min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                active ? activeBg : 'text-ink-muted hover:bg-surface-muted hover:text-ink'
              }`}
            >
              <Icon className={`h-5 w-5 ${iconColor}`} strokeWidth={active ? 2.2 : 1.85} />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
