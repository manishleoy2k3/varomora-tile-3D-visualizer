import type { ReactNode } from 'react';
import { BottomTabBar } from './BottomTabBar';

interface AppShellProps {
  children: ReactNode;
  hideTabBar?: boolean;
}

export function AppShell({ children, hideTabBar = false }: AppShellProps) {
  return (
    <div className="flex min-h-full flex-col bg-surface text-ink">
      <header className="sticky top-0 z-20 border-b border-border bg-surface-elevated/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-sm font-bold tracking-wider text-white">
              V
            </div>
            <div>
              <span className="text-base font-semibold tracking-tight text-ink sm:text-lg">
                Varomora
              </span>
              <span className="ml-2 hidden text-xs font-medium text-ink-muted sm:inline">
                3D Tile Visualizer
              </span>
            </div>
          </div>
          <span className="rounded-full bg-surface-muted px-3 py-1 text-xs font-medium text-ink-muted">
            Showroom Edition
          </span>
        </div>
      </header>

      <main className={`flex-1 ${hideTabBar ? '' : 'pb-24'}`}>{children}</main>

      {!hideTabBar && <BottomTabBar />}
    </div>
  );
}
