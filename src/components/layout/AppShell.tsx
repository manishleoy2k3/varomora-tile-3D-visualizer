import { useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  Bell,
  Check,
  ChevronRight,
  HelpCircle,
  Menu,
  Settings,
  Shield,
  User,
  X,
} from 'lucide-react';
import { BottomTabBar } from './BottomTabBar';

interface AppShellProps {
  children: ReactNode;
  hideTabBar?: boolean;
}

type ProfileSectionId = 'account' | 'notifications' | 'preferences' | 'privacy' | 'help';

const PROFILE_SECTIONS: {
  id: ProfileSectionId;
  label: string;
  description: string;
  Icon: typeof User;
}[] = [
  { id: 'account', label: 'My Profile', description: 'Manage your name & contact info', Icon: User },
  {
    id: 'notifications',
    label: 'Notifications',
    description: 'Project & render updates',
    Icon: Bell,
  },
  { id: 'preferences', label: 'Preferences', description: 'Units, theme & defaults', Icon: Settings },
  { id: 'privacy', label: 'Privacy & Security', description: 'Account access & data', Icon: Shield },
  { id: 'help', label: 'Help & Support', description: 'Guides & showroom contact', Icon: HelpCircle },
];

export function AppShell({ children, hideTabBar = false }: AppShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<ProfileSectionId | null>(null);

  const [profileName, setProfileName] = useState(
    () => localStorage.getItem('ng_profile_name') || 'Nandi Granite Guest',
  );
  const [profilePhone, setProfilePhone] = useState(
    () => localStorage.getItem('ng_profile_phone') || '',
  );
  const [savedNotice, setSavedNotice] = useState(false);

  const [notifyProjects, setNotifyProjects] = useState(
    () => localStorage.getItem('ng_notify_projects') !== 'false',
  );
  const [notifyRenders, setNotifyRenders] = useState(
    () => localStorage.getItem('ng_notify_renders') !== 'false',
  );
  const [unit, setUnit] = useState<'feet' | 'meters'>(
    () => (localStorage.getItem('ng_pref_unit') as 'feet' | 'meters') || 'feet',
  );

  const closeDrawer = () => {
    setDrawerOpen(false);
    setActiveSection(null);
    setSavedNotice(false);
  };

  const handleSaveProfile = () => {
    localStorage.setItem('ng_profile_name', profileName.trim() || 'Nandi Granite Guest');
    localStorage.setItem('ng_profile_phone', profilePhone.trim());
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const activeMeta = PROFILE_SECTIONS.find((s) => s.id === activeSection);

  return (
    <div className="flex min-h-full flex-col bg-surface text-ink">
      <header className="sticky top-0 z-20 border-b border-slate-300/80 bg-slate-200/90 backdrop-blur">
        <div className="mx-auto grid max-w-7xl grid-cols-3 items-center px-4 py-2.5 sm:px-6 lg:px-8">
          <div className="flex items-center justify-start">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open profile menu"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-ink transition-colors hover:bg-slate-300/60"
            >
              <Menu className="h-6 w-6" />
            </button>
          </div>

          <div className="flex items-center justify-center gap-2.5">
            <img
              src="/nandi-logo.jpg"
              alt="Nandi Granite"
              className="h-10 w-10 rounded-lg object-cover shadow-sm"
            />
            <span className="whitespace-nowrap text-base font-semibold tracking-tight text-ink sm:text-lg">
              Nandi Granite
            </span>
          </div>

          <div aria-hidden="true" />
        </div>
      </header>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={closeDrawer}
            aria-hidden="true"
          />

          <aside
            aria-label="Profile menu"
            className="relative z-50 flex h-full w-80 max-w-[85vw] flex-col bg-surface-elevated shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-border px-4 py-3.5">
              {activeMeta ? (
                <button
                  type="button"
                  onClick={() => setActiveSection(null)}
                  className="flex items-center gap-2 rounded-lg px-1.5 py-1 text-sm font-semibold text-ink hover:bg-surface-muted"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>{activeMeta.label}</span>
                </button>
              ) : (
                <span className="text-sm font-semibold text-ink">Profile</span>
              )}
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close profile menu"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {!activeSection && (
              <>
                <div className="border-b border-border bg-brand-soft/60 px-4 py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand text-white shadow-sm">
                      <User className="h-6 w-6" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">
                        {profileName || 'Nandi Granite Guest'}
                      </p>
                      <p className="truncate text-xs text-ink-muted">
                        {profilePhone || 'Showroom Visualizer'}
                      </p>
                    </div>
                  </div>
                </div>

                <nav className="flex-1 overflow-y-auto p-3">
                  <ul className="space-y-1">
                    {PROFILE_SECTIONS.map(({ id, label, description, Icon }) => (
                      <li key={id}>
                        <button
                          type="button"
                          onClick={() => setActiveSection(id)}
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-surface-muted"
                        >
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-ink">
                            <Icon className="h-4 w-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-ink">{label}</p>
                            <p className="truncate text-xs text-ink-muted">{description}</p>
                          </div>
                          <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </nav>
              </>
            )}

            {activeSection === 'account' && (
              <div className="flex-1 space-y-4 overflow-y-auto p-4">
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-muted">
                    Display Name
                  </label>
                  <input
                    type="text"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-brand"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-muted">
                    Phone / Email
                  </label>
                  <input
                    type="text"
                    value={profilePhone}
                    onChange={(e) => setProfilePhone(e.target.value)}
                    placeholder="Optional contact info"
                    className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-brand"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleSaveProfile}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-hover"
                >
                  {savedNotice ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Saved</span>
                    </>
                  ) : (
                    <span>Save Profile</span>
                  )}
                </button>
              </div>
            )}

            {activeSection === 'notifications' && (
              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                <label className="flex items-center justify-between rounded-xl border border-border p-3">
                  <div>
                    <p className="text-sm font-medium text-ink">Project Updates</p>
                    <p className="text-xs text-ink-muted">Alerts when rooms are saved</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifyProjects}
                    onChange={(e) => {
                      setNotifyProjects(e.target.checked);
                      localStorage.setItem('ng_notify_projects', String(e.target.checked));
                    }}
                    className="h-4 w-4 accent-brand"
                  />
                </label>
                <label className="flex items-center justify-between rounded-xl border border-border p-3">
                  <div>
                    <p className="text-sm font-medium text-ink">Render Alerts</p>
                    <p className="text-xs text-ink-muted">Notify when 3D renders finish</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifyRenders}
                    onChange={(e) => {
                      setNotifyRenders(e.target.checked);
                      localStorage.setItem('ng_notify_renders', String(e.target.checked));
                    }}
                    className="h-4 w-4 accent-brand"
                  />
                </label>
              </div>
            )}

            {activeSection === 'preferences' && (
              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                <p className="text-xs font-medium text-ink-muted">Measurement Units</p>
                <div className="grid grid-cols-2 gap-2">
                  {(['feet', 'meters'] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => {
                        setUnit(u);
                        localStorage.setItem('ng_pref_unit', u);
                      }}
                      className={`rounded-xl border px-3 py-2 text-sm font-medium capitalize transition-colors ${
                        unit === u
                          ? 'border-brand bg-brand-soft text-ink'
                          : 'border-border text-ink-muted hover:bg-surface-muted'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activeSection === 'privacy' && (
              <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm text-ink-muted">
                <p>
                  Your profile details, preferences, and saved spaces are stored locally on this
                  device.
                </p>
                <p className="text-xs">
                  No personal data is sent to external servers from this visualizer.
                </p>
              </div>
            )}

            {activeSection === 'help' && (
              <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm text-ink-muted">
                <p className="font-medium text-ink">Nandi Granite 3D Visualizer</p>
                <p>
                  Select any room on the Home screen or create a custom space to preview granite and
                  tile layouts in 3D.
                </p>
                <p className="text-xs">
                  For showroom assistance, contact your Nandi Granite representative.
                </p>
              </div>
            )}

            <div className="border-t border-border px-4 py-3 text-xs text-ink-muted">
              Nandi Granite 3D Visualizer
            </div>
          </aside>
        </div>
      )}

      <main className="flex flex-1 flex-col">{children}</main>

      {!hideTabBar && <BottomTabBar />}
    </div>
  );
}
