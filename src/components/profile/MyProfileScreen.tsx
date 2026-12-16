import { useRef, useState, type ChangeEvent } from 'react';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  FileText,
  Film,
  Home,
  Mail,
  MapPin,
  Pencil,
  Share2,
  Smartphone,
  Store,
  User,
} from 'lucide-react';

type ProfileTab = 'profile' | 'pdf_status' | 'company_access';

export interface ProfileData {
  name: string;
  userId: string;
  subscriptionEndDate: string;
  phone: string;
  gstNumber: string;
  businessName: string;
  state: string;
  city: string;
  email: string;
  avatarUrl: string;
}

const STORAGE_KEY = 'ng_profile_details_v1';

const DEFAULT_PROFILE: ProfileData = {
  name: 'MANISH',
  userId: '658375',
  subscriptionEndDate: '2026-12-18',
  phone: '9625291763',
  gstNumber: '',
  businessName: 'MANISH',
  state: 'None',
  city: 'Gurgaon',
  email: 'EMAIL.SINGH.RENU@GMAIL.COM',
  avatarUrl: '',
};

const STATE_OPTIONS = [
  'None',
  'Delhi',
  'Gujarat',
  'Haryana',
  'Karnataka',
  'Maharashtra',
  'Rajasthan',
  'Tamil Nadu',
  'Uttar Pradesh',
];

const CITY_OPTIONS = [
  'Gurgaon',
  'Ahmedabad',
  'Bengaluru',
  'Chennai',
  'Delhi',
  'Jaipur',
  'Morbi',
  'Mumbai',
  'Noida',
  'Pune',
];

function loadProfile(): ProfileData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return { ...DEFAULT_PROFILE, ...JSON.parse(raw) };
    }
  } catch {
    // ignore malformed storage
  }
  const legacyName = localStorage.getItem('ng_profile_name');
  const legacyPhone = localStorage.getItem('ng_profile_phone');
  return {
    ...DEFAULT_PROFILE,
    name: legacyName || DEFAULT_PROFILE.name,
    phone: legacyPhone || DEFAULT_PROFILE.phone,
  };
}

interface MyProfileScreenProps {
  onBack: () => void;
  designsCount?: number;
  sharedCount?: number;
  videosCount?: number;
}

export function MyProfileScreen({
  onBack,
  designsCount = 0,
  sharedCount = 0,
  videosCount = 0,
}: MyProfileScreenProps) {
  const [activeTab, setActiveTab] = useState<ProfileTab>('profile');
  const [profile, setProfile] = useState<ProfileData>(loadProfile);
  const [isEditing, setIsEditing] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [suggestion, setSuggestion] = useState('');
  const [suggestionSent, setSuggestionSent] = useState(false);
  const [logoutNotice, setLogoutNotice] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const persistProfile = (next: ProfileData) => {
    setProfile(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    localStorage.setItem('ng_profile_name', next.name.trim() || DEFAULT_PROFILE.name);
    localStorage.setItem('ng_profile_phone', next.phone.trim());
  };

  const handleToggleEdit = () => {
    if (isEditing) {
      persistProfile(profile);
      setIsEditing(false);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2000);
    } else {
      setIsEditing(true);
    }
  };

  const handleAvatarChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        persistProfile({ ...profile, avatarUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSuggestionSubmit = () => {
    if (!suggestion.trim()) return;
    setSuggestion('');
    setSuggestionSent(true);
    setTimeout(() => setSuggestionSent(false), 2500);
  };

  const handleLogout = () => {
    setLogoutNotice(true);
    setTimeout(() => setLogoutNotice(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#f2f4f7] text-slate-800">
      {/* Top Header */}
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 shadow-sm">
        <button
          type="button"
          onClick={onBack}
          aria-label="Go back"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#0f3d5e] transition-colors hover:bg-slate-100"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
        <h1 className="text-lg font-semibold text-slate-800">My Profile</h1>
        <div className="w-9" />
      </header>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-xl px-4 py-5 space-y-5">
          {/* Top Segmented Tabs */}
          <div className="flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className={`rounded-md px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors shadow-sm ${
                activeTab === 'profile'
                  ? 'bg-[#dbe7f4] text-[#2b6cb0]'
                  : 'bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              My Profile
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('pdf_status')}
              className={`rounded-md px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors shadow-sm ${
                activeTab === 'pdf_status'
                  ? 'bg-[#dbe7f4] text-[#2b6cb0]'
                  : 'bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              Pdf Status
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('company_access')}
              className={`rounded-md px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors shadow-sm ${
                activeTab === 'company_access'
                  ? 'bg-[#dbe7f4] text-[#2b6cb0]'
                  : 'bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              Tiles Company Access
            </button>
          </div>

          {activeTab === 'profile' && (
            <>
              {/* Profile Summary Card */}
              <div className="rounded-xl bg-white p-5 shadow-sm">
                <div className="flex flex-col items-center text-center">
                  {/* Avatar */}
                  <div className="relative mb-3">
                    <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-[#e6effa]">
                      {profile.avatarUrl ? (
                        <img
                          src={profile.avatarUrl}
                          alt={profile.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <User className="h-12 w-12 text-[#9ec2e6]" fill="#9ec2e6" />
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      aria-label="Change profile photo"
                      className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full bg-[#2b82e3] text-white shadow ring-2 ring-white hover:bg-[#1f6ec7]"
                    >
                      <Camera className="h-3.5 w-3.5" />
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarChange}
                      className="hidden"
                    />
                  </div>

                  {/* Name, ID, Subscription */}
                  <h2 className="text-base font-bold tracking-wide text-slate-800 uppercase">
                    {profile.name || 'MANISH'}
                  </h2>
                  <p className="mt-0.5 text-sm font-medium text-slate-600">{profile.userId}</p>
                  <p className="mt-1 text-xs italic text-slate-500">
                    Subscription End Date : {profile.subscriptionEndDate}
                  </p>

                  {/* Logout Button */}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-3 rounded-md bg-[#2b82e3] px-10 py-1.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#1f6ec7]"
                  >
                    {logoutNotice ? 'Logged out (Demo)' : 'Logout'}
                  </button>
                </div>

                {/* 3-Column Stats */}
                <div className="mt-5 grid grid-cols-3 gap-2.5">
                  <div className="flex flex-col items-center rounded-lg border border-slate-200/80 bg-white px-2 py-3 text-center">
                    <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-[#eaf1fa] text-[#1e6091]">
                      <Home className="h-5 w-5" />
                    </div>
                    <span className="text-base font-bold text-[#2b82e3]">{designsCount}</span>
                    <span className="mt-1 text-[11px] leading-tight text-slate-600">
                      Designs made by user
                    </span>
                  </div>

                  <div className="flex flex-col items-center rounded-lg border border-slate-200/80 bg-white px-2 py-3 text-center">
                    <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-[#eaf1fa] text-[#1e6091]">
                      <Share2 className="h-5 w-5" />
                    </div>
                    <span className="text-base font-bold text-[#2b82e3]">{sharedCount}</span>
                    <span className="mt-1 text-[11px] leading-tight text-slate-600">
                      Designs shared by user
                    </span>
                  </div>

                  <div className="flex flex-col items-center rounded-lg border border-slate-200/80 bg-white px-2 py-3 text-center">
                    <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-[#eaf1fa] text-[#1e6091]">
                      <Film className="h-5 w-5" />
                    </div>
                    <span className="text-base font-bold text-[#2b82e3]">{videosCount}</span>
                    <span className="mt-1 text-[11px] leading-tight text-slate-600">
                      Videos created by user
                    </span>
                  </div>
                </div>
              </div>

              {/* Account Details Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-slate-800">Account Details</h3>
                  <button
                    type="button"
                    onClick={handleToggleEdit}
                    className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
                  >
                    {isEditing ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Save</span>
                      </>
                    ) : savedNotice ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Saved</span>
                      </>
                    ) : (
                      <>
                        <span>Edit</span>
                        <Pencil className="h-3 w-3 text-slate-600" />
                      </>
                    )}
                  </button>
                </div>

                {/* Field 1: Name */}
                <div className="flex items-center gap-3 rounded-lg bg-white px-3.5 py-3 shadow-sm">
                  <User className="h-4 w-4 shrink-0 text-slate-500" />
                  <input
                    type="text"
                    value={profile.name}
                    disabled={!isEditing}
                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                    placeholder="Full Name"
                    className="w-full bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none disabled:cursor-default"
                  />
                </div>

                {/* Field 2: Phone */}
                <div className="flex items-center gap-3 rounded-lg bg-white px-3.5 py-3 shadow-sm">
                  <Smartphone className="h-4 w-4 shrink-0 text-slate-500" />
                  <input
                    type="tel"
                    value={profile.phone}
                    disabled={!isEditing}
                    onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                    placeholder="Phone Number"
                    className="w-full bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none disabled:cursor-default"
                  />
                </div>

                {/* Field 3: GST Number */}
                <div className="flex items-center gap-3 rounded-lg bg-white px-3.5 py-3 shadow-sm">
                  <FileText className="h-4 w-4 shrink-0 text-slate-500" />
                  <input
                    type="text"
                    value={profile.gstNumber}
                    disabled={!isEditing}
                    onChange={(e) => setProfile({ ...profile, gstNumber: e.target.value })}
                    placeholder="GST number"
                    className="w-full bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none disabled:cursor-default"
                  />
                </div>

                {/* Field 4: Business / Shop Name */}
                <div className="flex items-center gap-3 rounded-lg bg-white px-3.5 py-3 shadow-sm">
                  <Store className="h-4 w-4 shrink-0 text-slate-500" />
                  <input
                    type="text"
                    value={profile.businessName}
                    disabled={!isEditing}
                    onChange={(e) => setProfile({ ...profile, businessName: e.target.value })}
                    placeholder="Company / Showroom Name"
                    className="w-full bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none disabled:cursor-default"
                  />
                </div>

                {/* Field 5: State */}
                <div className="relative flex items-center gap-3 rounded-lg bg-white px-3.5 py-3 shadow-sm">
                  <MapPin className="h-4 w-4 shrink-0 text-slate-500" />
                  <select
                    value={profile.state}
                    disabled={!isEditing}
                    onChange={(e) => setProfile({ ...profile, state: e.target.value })}
                    className={`w-full appearance-none bg-transparent pr-6 text-sm focus:outline-none disabled:cursor-default ${
                      profile.state === 'None' ? 'text-slate-400' : 'text-slate-800'
                    }`}
                  >
                    {STATE_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3.5 h-4 w-4 text-slate-400" />
                </div>

                {/* Field 6: City */}
                <div className="relative flex items-center gap-3 rounded-lg bg-white px-3.5 py-3 shadow-sm">
                  <MapPin className="h-4 w-4 shrink-0 text-slate-500" />
                  <select
                    value={profile.city}
                    disabled={!isEditing}
                    onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                    className="w-full appearance-none bg-transparent pr-6 text-sm text-slate-600 focus:outline-none disabled:cursor-default"
                  >
                    {CITY_OPTIONS.map((ct) => (
                      <option key={ct} value={ct}>
                        {ct}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3.5 h-4 w-4 text-slate-400" />
                </div>

                {/* Field 7: Email */}
                <div className="flex items-center gap-3 rounded-lg bg-white px-3.5 py-3 shadow-sm">
                  <Mail className="h-4 w-4 shrink-0 text-slate-500" />
                  <input
                    type="email"
                    value={profile.email}
                    disabled={!isEditing}
                    onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                    placeholder="Email Address"
                    className="w-full bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none disabled:cursor-default"
                  />
                </div>
              </div>

              {/* Provide Suggestions Section */}
              <div className="space-y-3 pt-1 pb-4">
                <h3 className="text-base font-semibold text-slate-800">Provide Suggestions</h3>
                <textarea
                  rows={4}
                  value={suggestion}
                  onChange={(e) => setSuggestion(e.target.value)}
                  placeholder="Write Suggestions"
                  className="w-full resize-none rounded-lg bg-white p-3.5 text-sm text-slate-800 placeholder:text-slate-400 shadow-sm focus:outline-none focus:ring-2 focus:ring-[#2b82e3]/40"
                />
                <button
                  type="button"
                  onClick={handleSuggestionSubmit}
                  className="w-full rounded-md bg-[#2b82e3] py-3 text-sm font-semibold tracking-wider text-white shadow-sm transition-colors hover:bg-[#1f6ec7]"
                >
                  {suggestionSent ? 'SUBMITTED — THANK YOU!' : 'SUBMIT'}
                </button>
              </div>
            </>
          )}

          {activeTab === 'pdf_status' && (
            <div className="rounded-xl bg-white p-6 text-center shadow-sm">
              <FileText className="mx-auto mb-3 h-10 w-10 text-[#2b82e3]" />
              <h3 className="text-base font-semibold text-slate-800">Pdf Status</h3>
              <p className="mt-1 text-sm text-slate-500">
                No exported PDF catalogues or room quotes yet. Export a design to track its PDF
                generation status here.
              </p>
            </div>
          )}

          {activeTab === 'company_access' && (
            <div className="rounded-xl bg-white p-6 text-center shadow-sm">
              <Store className="mx-auto mb-3 h-10 w-10 text-[#2b82e3]" />
              <h3 className="text-base font-semibold text-slate-800">Tiles Company Access</h3>
              <p className="mt-1 text-sm text-slate-500">
                You currently have active access to the <span className="font-medium text-slate-700">Nandi Granite</span> &amp;{' '}
                <span className="font-medium text-slate-700">Varomora</span> 3D tile libraries.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
