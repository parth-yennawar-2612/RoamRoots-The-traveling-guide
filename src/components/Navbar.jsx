import { useEffect, useState } from 'react';
import {
  Search,
  Compass,
  Camera,
  Info,
  Map as MapIcon,
  Route,
  Hotel,
  Utensils,
  MapPin,
  BookmarkCheck,
  ChevronDown,
  ChevronRight,
  PlusCircle,
  Sparkles,
  Sun,
  Moon,
  User,
  Settings,
} from 'lucide-react';
import BrandLogo from './BrandLogo';
import { isHostEmail } from '../utils/authStorage';

export default function Navbar({
  activeTab = 'explorer',
  onSelectTab = () => {},
  tripsCount = 0,
  activeQuery = '',
  showPlacesList = false,
  hasSelectedPlace = false,
  theme = 'light',
  onToggleTheme = () => {},
  currentProfile = null,
}) {
  const hasSearchShortcuts = showPlacesList || hasSelectedPlace || Boolean(activeQuery);
  const [shortcutsOpen, setShortcutsOpen] = useState(
    () => Boolean(showPlacesList || hasSelectedPlace),
  );

  useEffect(() => {
    if (showPlacesList || hasSelectedPlace) {
      setShortcutsOpen(true);
    }
  }, [showPlacesList, hasSelectedPlace, activeQuery]);

  const isDark = theme !== 'light';
  const isHostUser = isHostEmail(currentProfile?.email);

  const searchShortcuts = [
    { href: '#search', label: 'Search Bar', icon: Search, show: true },
    {
      href: '#nearby',
      label: 'Nearest Places',
      icon: Compass,
      show: showPlacesList,
    },
    {
      href: '#place-images',
      label: 'Photos',
      icon: Camera,
      show: hasSelectedPlace,
    },
    {
      href: '#place-info',
      label: 'Place Guide',
      icon: Info,
      show: hasSelectedPlace,
    },
    {
      href: '#map',
      label: 'Maps & Street View',
      icon: MapIcon,
      show: hasSelectedPlace,
    },
    {
      href: '#travel-guide',
      label: 'Travelling Guide',
      icon: Route,
      show: hasSelectedPlace,
    },
    {
      href: '#nearby-stays',
      label: 'Hotels & Stays',
      icon: Hotel,
      show: hasSelectedPlace,
    },
    {
      href: '#nearby-food',
      label: 'Nearby Food',
      icon: Utensils,
      show: hasSelectedPlace,
    },
    {
      href: '#more-places',
      label: 'More Nearby Places',
      icon: MapPin,
      show: hasSelectedPlace,
    },
  ].filter((item) => item.show);

  const handleShortcutClick = (e, href) => {
    e.preventDefault();
    onSelectTab('explorer');
    setTimeout(() => {
      const target = document.querySelector(href);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    }, 40);
  };

  return (
    <>
      {/* Mobile View (< 768px): Top Sticky Glass Header */}
      <header className="uw-navbar-glass sticky top-0 z-40 border-b md:hidden">
        <div className="flex items-center justify-between gap-2 px-4 py-3">
          <button
            type="button"
            onClick={() => onSelectTab('explorer')}
            aria-label="RoamRoot Home"
            className="text-left"
          >
            <BrandLogo variant={isDark ? 'dark' : 'light'} />
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={`Switch to ${isDark ? 'Light' : 'Dark'} theme`}
              className="uw-btn-3d-soft inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold"
            >
              {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span>{isDark ? 'Light' : 'Dark'}</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('settings')}
              aria-label="Open Settings"
              className={`inline-flex items-center justify-center rounded-lg p-1.5 ${
                activeTab === 'settings' ? 'uw-btn-3d' : 'uw-btn-3d-soft border'
              }`}
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Mobile Main Tabs */}
        <div
          className="flex items-center gap-1.5 overflow-x-auto border-t px-3 py-2"
          style={{ borderColor: 'var(--card-border)' }}
        >
          <button
            type="button"
            onClick={() => onSelectTab('explorer')}
            className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
              activeTab === 'explorer' ? 'uw-btn-3d' : 'uw-btn-3d-soft'
            }`}
          >
            <Search className="h-3.5 w-3.5" />
            <span>Explore</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('suggest-trip')}
            className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
              activeTab === 'suggest-trip' ? 'uw-btn-3d' : 'uw-btn-3d-soft'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Suggest Trip</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('make-trip')}
            className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
              activeTab === 'make-trip' ? 'uw-btn-3d' : 'uw-btn-3d-soft'
            }`}
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>Make Trip</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('my-trips')}
            className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
              activeTab === 'my-trips' ? 'uw-btn-3d' : 'uw-btn-3d-soft'
            }`}
          >
            <BookmarkCheck className="h-3.5 w-3.5" />
            <span>Trips ({tripsCount})</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('profile')}
            className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
              activeTab === 'profile' ? 'uw-btn-3d' : 'uw-btn-3d-soft'
            }`}
          >
            <User className="h-3.5 w-3.5" />
            <span>
              {currentProfile
                ? `${(currentProfile.name || 'User').split(' ')[0]} (${isHostUser ? 'Host' : 'User'})`
                : 'Profile'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('settings')}
            className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
              activeTab === 'settings' ? 'uw-btn-3d' : 'uw-btn-3d-soft'
            }`}
          >
            <Settings className="h-3.5 w-3.5" />
            <span>Settings</span>
          </button>
        </div>

        {/* Mobile Search Shortcuts Dropdown when search is active */}
        {hasSearchShortcuts && (
          <div
            className="border-t px-3 py-1.5"
            style={{ borderColor: 'var(--card-border)' }}
          >
            <button
              type="button"
              onClick={() => setShortcutsOpen((prev) => !prev)}
              className="flex w-full items-center justify-between py-1 text-xs font-bold"
              style={{ color: 'var(--text)' }}
            >
              <span className="inline-flex items-center gap-1.5">
                <Compass className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />
                <span>Search Shortcuts ({searchShortcuts.length})</span>
              </span>
              {shortcutsOpen ? (
                <ChevronDown className="h-4 w-4" style={{ color: 'var(--primary)' }} />
              ) : (
                <ChevronRight className="h-4 w-4" style={{ color: 'var(--primary)' }} />
              )}
            </button>

            {shortcutsOpen && (
              <nav className="mt-1.5 flex items-center gap-2 overflow-x-auto pb-1 text-xs font-semibold">
                {searchShortcuts.map((item) => {
                  const Icon = item.icon;
                  return (
                    <a
                      key={item.href}
                      href={item.href}
                      onClick={(e) => handleShortcutClick(e, item.href)}
                      className="uw-btn-3d-soft inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5"
                    >
                      <Icon className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />
                      <span>{item.label}</span>
                    </a>
                  );
                })}
              </nav>
            )}
          </div>
        )}
      </header>

      {/* Tablet & Desktop View (>= 768px): Frosted Glass Left Sidebar */}
      <aside className="uw-sidebar-3d hidden md:flex md:w-68 lg:w-74 md:shrink-0 md:flex-col md:justify-between md:sticky md:top-0 md:h-screen md:overflow-y-auto border-r">
        <div className="p-6">
          <button
            type="button"
            onClick={() => onSelectTab('explorer')}
            aria-label="RoamRoot Home"
            className="block text-left"
          >
            <BrandLogo variant={isDark ? 'dark' : 'light'} />
          </button>

          <div className="mt-7">
            <div
              className="px-2 text-[11px] font-bold tracking-[0.16em] uppercase"
              style={{ color: 'var(--muted)' }}
            >
              Navigation Menu
            </div>

            <nav className="mt-3 space-y-2.5" aria-label="Main Menu Tabs">
              {/* Tab 1 (Main Tab): Explorer Menu + Search Shortcuts Dropdown */}
              <div
                className="rounded-xl border p-1.5"
                style={{
                  borderColor: 'var(--card-border)',
                  backgroundColor: 'color-mix(in srgb, var(--surface) 60%, transparent)',
                }}
              >
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onSelectTab('explorer')}
                    className={`flex flex-1 items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-bold transition ${
                      activeTab === 'explorer' ? 'uw-btn-3d' : 'hover:bg-white/10'
                    }`}
                  >
                    <Search className="h-4 w-4" />
                    <span>Explorer Menu</span>
                  </button>

                  {hasSearchShortcuts && (
                    <button
                      type="button"
                      onClick={() => setShortcutsOpen((prev) => !prev)}
                      aria-expanded={shortcutsOpen}
                      aria-label="Toggle search shortcuts dropdown"
                      title="Search shortcuts dropdown"
                      className="rounded-lg p-2 transition hover:bg-white/15"
                      style={{ color: 'var(--primary)' }}
                    >
                      {shortcutsOpen ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </button>
                  )}
                </div>

                {/* Dropdown with all shortcuts whenever search runs */}
                {hasSearchShortcuts && shortcutsOpen && (
                  <div
                    className="uw-animate-enter mt-1.5 space-y-1 border-t px-1 pt-2 pb-1"
                    style={{ borderColor: 'var(--card-border)' }}
                  >
                    <div
                      className="px-2 pb-0.5 text-[10px] font-bold tracking-wider uppercase"
                      style={{ color: 'var(--muted)' }}
                    >
                      Search Shortcuts
                    </div>
                    {searchShortcuts.map((item) => {
                      const Icon = item.icon;
                      return (
                        <a
                          key={item.href}
                          href={item.href}
                          onClick={(e) => handleShortcutClick(e, item.href)}
                          className="group flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition hover:bg-white/10"
                          style={{ color: 'var(--text)' }}
                        >
                          <Icon
                            className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:scale-110"
                            style={{ color: 'var(--secondary)' }}
                          />
                          <span className="truncate">{item.label}</span>
                        </a>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Tab 2: Trip Suggestions */}
              <button
                type="button"
                onClick={() => onSelectTab('suggest-trip')}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-bold transition ${
                  activeTab === 'suggest-trip' ? 'uw-btn-3d' : 'uw-btn-3d-soft border'
                }`}
              >
                <Sparkles className="h-4 w-4" />
                <span>Trip Suggestions</span>
              </button>

              {/* Tab 3: Make a Trip */}
              <button
                type="button"
                onClick={() => onSelectTab('make-trip')}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-bold transition ${
                  activeTab === 'make-trip' ? 'uw-btn-3d' : 'uw-btn-3d-soft border'
                }`}
              >
                <PlusCircle className="h-4 w-4" />
                <span>Make a Trip</span>
              </button>

              {/* Tab 3: My Trips */}
              <button
                type="button"
                onClick={() => onSelectTab('my-trips')}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-sm font-bold transition ${
                  activeTab === 'my-trips' ? 'uw-btn-3d' : 'uw-btn-3d-soft border'
                }`}
              >
                <span className="flex items-center gap-3">
                  <BookmarkCheck className="h-4 w-4" />
                  <span>My Trips</span>
                </span>
                <span
                  className="rounded-full px-2 py-0.5 text-[11px] font-extrabold"
                  style={{
                    backgroundColor:
                      activeTab === 'my-trips'
                        ? 'rgba(0,0,0,0.18)'
                        : 'color-mix(in srgb, var(--primary) 22%, transparent)',
                    color: activeTab === 'my-trips' ? 'inherit' : 'var(--primary)',
                  }}
                >
                  {tripsCount}
                </span>
              </button>

              {/* Tab 4: Profile (1 Host or Standard User) */}
              <button
                type="button"
                onClick={() => onSelectTab('profile')}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-sm font-bold transition ${
                  activeTab === 'profile' ? 'uw-btn-3d' : 'uw-btn-3d-soft border'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  {currentProfile?.photoDataUrl ? (
                    <img
                      src={currentProfile.photoDataUrl}
                      alt={currentProfile.name}
                      className="h-5 w-5 shrink-0 rounded-full object-cover ring-1 ring-white/40"
                    />
                  ) : (
                    <User className="h-4 w-4 shrink-0" />
                  )}
                  <span className="truncate">
                    {currentProfile ? currentProfile.name : 'Profile'}
                  </span>
                </span>
                <span
                  className="shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold uppercase"
                  style={{
                    backgroundColor:
                      activeTab === 'profile'
                        ? 'rgba(0,0,0,0.16)'
                        : isHostUser
                          ? 'color-mix(in srgb, var(--primary) 22%, transparent)'
                          : 'color-mix(in srgb, var(--secondary) 22%, transparent)',
                    color:
                      activeTab === 'profile'
                        ? 'inherit'
                        : isHostUser
                          ? 'var(--primary)'
                          : 'var(--secondary)',
                  }}
                >
                  {currentProfile ? (isHostUser ? 'Host' : 'User') : 'Login'}
                </span>
              </button>

              {/* Tab 5: Settings */}
              <button
                type="button"
                onClick={() => onSelectTab('settings')}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-bold transition ${
                  activeTab === 'settings' ? 'uw-btn-3d' : 'uw-btn-3d-soft border'
                }`}
              >
                <Settings className="h-4 w-4" />
                <span>Settings</span>
              </button>
            </nav>
          </div>
        </div>

        {/* Clean Sidebar Bottom: Quick Theme Pill + Credits */}
        <div
          className="space-y-3 border-t p-5"
          style={{ borderColor: 'var(--card-border)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold" style={{ color: 'var(--muted)' }}>
              {isDark ? '#07 Obsidian' : '#09 Cappadocia'}
            </span>
            <button
              type="button"
              onClick={onToggleTheme}
              className="uw-btn-3d-soft inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold"
            >
              {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span>{isDark ? 'Light' : 'Dark'}</span>
            </button>
          </div>

          <div className="text-[11px]" style={{ color: 'var(--muted)' }}>
            © 2026 RoamRoot · Parth Yennawar · Partner: Pratiksha Kolhe
          </div>
        </div>
      </aside>
    </>
  );
}
