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
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <img
              src="/nandi-logo.jpg"
              alt="Nandi Granite"
              className="h-10 w-10 rounded-lg object-cover shadow-sm"
            />
            <span className="text-base font-semibold tracking-tight text-ink sm:text-lg">
              Nandi Granite
            </span>
          </div>
        </div>
      </header>

      <main className={`flex-1 ${hideTabBar ? '' : 'pb-24'}`}>{children}</main>

      {!hideTabBar && <BottomTabBar />}
    </div>
  );
}
