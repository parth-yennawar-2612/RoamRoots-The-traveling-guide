import {
  Settings,
  Moon,
  Sun,
  Play,
  Pause,
  SlidersHorizontal,
  Sparkles,
  Coins,
  Route,
  Bell,
  Download,
  RotateCcw,
  User,
  Ruler,
  Film,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CURRENCIES } from '../utils/currency';
import { TRANSPORT_MODES } from '../utils/travelGuide';
import {
  DEFAULT_USER_SETTINGS,
  OFFICIAL_SENDER_EMAIL,
} from '../utils/authStorage';
import { playProceedSound, setSoundEffectsEnabled } from '../utils/soundEffects';

export default function SettingsPage({
  settings = DEFAULT_USER_SETTINGS,
  onUpdateSettings = () => {},
  onResetSettings = () => {},
  currencyCode = 'USD',
  onChangeCurrency = () => {},
  currentProfile = null,
  trips = [],
  onReplayIntro = () => {},
  onOpenProfile = () => {},
  onNotify = () => {},
}) {
  const isDark = settings.theme !== 'light';

  const handleExportTrips = () => {
    try {
      const payload = JSON.stringify(
        {
          app: 'RoamRoot Travel Guide & Trip Planner',
          officialWebsiteEmail: OFFICIAL_SENDER_EMAIL,
          exportedAt: new Date().toISOString(),
          profileEmail: currentProfile?.email || 'guest',
          trips,
        },
        null,
        2,
      );
      const blob = new Blob([payload], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `roamroot-trips-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onNotify({
        type: 'success',
        title: 'Backup Downloaded',
        message: `Exported ${trips.length} trip plan(s) as JSON.`,
      });
    } catch {
      onNotify({
        type: 'error',
        title: 'Export Failed',
        message: 'Could not export trip backup in this browser.',
      });
    }
  };

  return (
    <div className="uw-animate-enter py-8 sm:py-10">
      <div className="mx-auto max-w-5xl space-y-6 px-4 sm:px-6">
        {/* Header */}
        <div className="uw-panel-3d rounded-2xl border-2 p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div
                className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold uppercase"
                style={{
                  borderColor: 'var(--card-border)',
                  color: 'var(--primary)',
                  backgroundColor: 'color-mix(in srgb, var(--primary) 14%, transparent)',
                }}
              >
                <Settings className="h-3.5 w-3.5" />
                <span>RoamRoot Preferences &amp; Controls</span>
              </div>
              <h1 className="font-display mt-2.5 text-2xl font-bold sm:text-3xl">
                Website &amp; Travel Settings
              </h1>
              <p className="mt-1 text-xs leading-relaxed sm:text-sm" style={{ color: 'var(--muted)' }}>
                Customize scenic themes, backdrop intensity, royal animation speed, travel guide
                defaults, currency, and trip backups.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onReplayIntro}
                className="uw-btn-3d-soft inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold"
              >
                <Film className="h-4 w-4" />
                <span>Replay Royal Intro</span>
              </button>

              <button
                type="button"
                onClick={onResetSettings}
                className="uw-btn-3d-soft inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reset Defaults</span>
              </button>
            </div>
          </div>

          {/* Profile Sync Banner */}
          <div
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs"
            style={{
              borderColor: 'var(--card-border)',
              backgroundColor: 'color-mix(in srgb, var(--primary) 10%, var(--surface))',
            }}
          >
            <span className="inline-flex items-center gap-2 font-semibold">
              <User className="h-4 w-4" style={{ color: 'var(--primary)' }} />
              {currentProfile ? (
                <span>
                  Synced to {currentProfile.role === 'Host & Owner' ? 'Host' : 'User'} profile:{' '}
                  <strong>{currentProfile.name}</strong> ({currentProfile.email})
                </span>
              ) : (
                <span>
                  Sign in as Host or User to store all settings &amp; trips in your profile.
                </span>
              )}
            </span>
            <button
              type="button"
              onClick={onOpenProfile}
              className="font-bold underline-offset-2 hover:underline"
              style={{ color: 'var(--secondary)' }}
            >
              {currentProfile ? 'Manage Profile →' : 'Sign In / Login →'}
            </button>
          </div>
        </div>

        {/* Section 1: Scenic Themes & Animations */}
        <div className="uw-panel-3d space-y-5 rounded-2xl border-2 p-6">
          <div className="flex items-center gap-2 border-b pb-3" style={{ borderColor: 'var(--card-border)' }}>
            <Sparkles className="h-5 w-5" style={{ color: 'var(--primary)' }} />
            <h2 className="font-display text-lg font-bold">1. Scenic Theme &amp; Animations</h2>
          </div>

          {/* Theme Visual Cards */}
          <div className="grid gap-4 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => onUpdateSettings({ theme: 'dark' })}
              className={`uw-card-3d rounded-2xl border-2 p-4 text-left ${
                isDark ? 'ring-2 ring-[var(--primary)]' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-sm font-extrabold">
                  <Moon className="h-4 w-4 text-[#EAB308]" />
                  <span>#07 Aviation First-Class Obsidian</span>
                </span>
                {isDark && (
                  <span className="rounded-full bg-[#EAB308] px-2 py-0.5 text-[10px] font-extrabold text-[#09090B]">
                    Active
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-xs" style={{ color: 'var(--muted)' }}>
                Dark obsidian sky, coastal cliffs silhouette, and gliding nautical compass &amp;
                meridian grid.
              </p>
              <div className="mt-3 flex gap-2">
                <span className="h-4 w-8 rounded bg-[#09090B] border border-white/20" />
                <span className="h-4 w-8 rounded bg-[#151519] border border-white/20" />
                <span className="h-4 w-8 rounded bg-[#EAB308]" />
                <span className="h-4 w-8 rounded bg-[#38BDF8]" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => onUpdateSettings({ theme: 'light' })}
              className={`uw-card-3d rounded-2xl border-2 p-4 text-left ${
                !isDark ? 'ring-2 ring-[var(--primary)]' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-sm font-extrabold">
                  <Sun className="h-4 w-4 text-[#EA580C]" />
                  <span>#09 Cappadocia Sunrise Balloons (Default)</span>
                </span>
                {!isDark && (
                  <span className="rounded-full bg-[#EA580C] px-2 py-0.5 text-[10px] font-extrabold text-white">
                    Active
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-xs" style={{ color: 'var(--muted)' }}>
                Warm sunrise sky, fairy chimney valleys silhouette, and rising hot air balloons &amp;
                clouds.
              </p>
              <div className="mt-3 flex gap-2">
                <span className="h-4 w-8 rounded bg-[#FFF7ED] border border-orange-300" />
                <span className="h-4 w-8 rounded bg-[#FFFFFF] border border-orange-300" />
                <span className="h-4 w-8 rounded bg-[#EA580C]" />
                <span className="h-4 w-8 rounded bg-[#E11D48]" />
              </div>
            </button>
          </div>

          {/* Motion, Intensity & Animation Speed Controls */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border p-4" style={{ borderColor: 'var(--card-border)' }}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase" style={{ color: 'var(--muted)' }}>
                  Sky Pattern Motion
                </span>
              </div>
              <p className="mt-1 text-[11px]" style={{ color: 'var(--muted)' }}>
                Pause or play the floating background pattern.
              </p>
              <button
                type="button"
                onClick={() => onUpdateSettings({ motionPaused: !settings.motionPaused })}
                className="uw-btn-3d-soft mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold"
              >
                {settings.motionPaused ? (
                  <>
                    <Play className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />
                    <span>Paused (Click to Play)</span>
                  </>
                ) : (
                  <>
                    <Pause className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />
                    <span>Running (Click to Pause)</span>
                  </>
                )}
              </button>
            </div>

            <div className="rounded-xl border p-4" style={{ borderColor: 'var(--card-border)' }}>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="settings-backdrop-intensity"
                  className="inline-flex items-center gap-1 text-xs font-bold uppercase"
                  style={{ color: 'var(--muted)' }}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />
                  <span>Backdrop Intensity</span>
                </label>
                <span className="text-xs font-extrabold" style={{ color: 'var(--primary)' }}>
                  {settings.backdropIntensity}%
                </span>
              </div>
              <p className="mt-1 text-[11px]" style={{ color: 'var(--muted)' }}>
                Adjust scenic sky pattern &amp; horizon visibility (0%–150%).
              </p>
              <input
                id="settings-backdrop-intensity"
                type="range"
                min={0}
                max={150}
                step={5}
                value={settings.backdropIntensity}
                onChange={(e) =>
                  onUpdateSettings({ backdropIntensity: Number(e.target.value) })
                }
                className="mt-4 h-2 w-full cursor-pointer accent-[var(--primary)]"
              />
            </div>

            <div className="rounded-xl border p-4" style={{ borderColor: 'var(--card-border)' }}>
              <label
                htmlFor="settings-anim-power"
                className="block text-xs font-bold uppercase"
                style={{ color: 'var(--muted)' }}
              >
                Animation Feel &amp; Power
              </label>
              <p className="mt-1 text-[11px]" style={{ color: 'var(--muted)' }}>
                Control speed and weight of 3D cards &amp; page transitions.
              </p>
              <select
                id="settings-anim-power"
                value={settings.animationPower}
                onChange={(e) => onUpdateSettings({ animationPower: e.target.value })}
                className="mt-3 w-full rounded-xl border px-3 py-2 text-xs font-bold focus:outline-none"
              >
                <option value="royal">Royal Slow &amp; Powerful (Recommended)</option>
                <option value="normal">Balanced / Normal</option>
                <option value="reduced">Minimal / Instant</option>
              </select>
            </div>
          </div>
        </div>

        {/* Section 2: Travel & Display Preferences */}
        <div className="uw-panel-3d space-y-5 rounded-2xl border-2 p-6">
          <div className="flex items-center gap-2 border-b pb-3" style={{ borderColor: 'var(--card-border)' }}>
            <Route className="h-5 w-5" style={{ color: 'var(--primary)' }} />
            <h2 className="font-display text-lg font-bold">2. Travel, Currency &amp; Alerts</h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="settings-currency-select"
                className="flex items-center gap-1.5 text-xs font-bold uppercase"
                style={{ color: 'var(--muted)' }}
              >
                <Coins className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />
                <span>Preferred Cost Currency</span>
              </label>
              <select
                id="settings-currency-select"
                value={currencyCode}
                onChange={(e) => onChangeCurrency(e.target.value)}
                className="mt-1.5 w-full rounded-xl border px-3 py-2.5 text-sm font-semibold focus:outline-none"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="settings-default-mode"
                className="flex items-center gap-1.5 text-xs font-bold uppercase"
                style={{ color: 'var(--muted)' }}
              >
                <Route className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />
                <span>Default Travelling Guide Mode</span>
              </label>
              <select
                id="settings-default-mode"
                value={settings.defaultTransportMode}
                onChange={(e) =>
                  onUpdateSettings({ defaultTransportMode: e.target.value })
                }
                className="mt-1.5 w-full rounded-xl border px-3 py-2.5 text-sm font-semibold focus:outline-none"
              >
                {TRANSPORT_MODES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span
                className="flex items-center gap-1.5 text-xs font-bold uppercase"
                style={{ color: 'var(--muted)' }}
              >
                <Ruler className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />
                <span>Distance Unit</span>
              </span>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {[
                  { id: 'km', label: 'Kilometers (km)' },
                  { id: 'mi', label: 'Miles (mi)' },
                ].map((unit) => (
                  <button
                    key={unit.id}
                    type="button"
                    onClick={() => onUpdateSettings({ distanceUnit: unit.id })}
                    className={`rounded-xl px-3 py-2.5 text-xs font-bold transition ${
                      settings.distanceUnit === unit.id ? 'uw-btn-3d' : 'uw-btn-3d-soft border'
                    }`}
                  >
                    {unit.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span
                className="flex items-center gap-1.5 text-xs font-bold uppercase"
                style={{ color: 'var(--muted)' }}
              >
                <Bell className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />
                <span>Website Notifications</span>
              </span>
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({ notificationsEnabled: !settings.notificationsEnabled })
                }
                className={`mt-1.5 inline-flex w-full items-center justify-between rounded-xl px-4 py-2.5 text-xs font-bold ${
                  settings.notificationsEnabled ? 'uw-btn-3d' : 'uw-btn-3d-soft border'
                }`}
              >
                <span>
                  {settings.notificationsEnabled
                    ? 'Notifications Enabled (Saves, Errors & Updates)'
                    : 'Notifications Muted'}
                </span>
                <span>{settings.notificationsEnabled ? 'ON' : 'OFF'}</span>
              </button>
            </div>

            <div className="sm:col-span-2">
              <span
                className="flex items-center gap-1.5 text-xs font-bold uppercase"
                style={{ color: 'var(--muted)' }}
              >
                {settings.soundEnabled !== false ? (
                  <Volume2 className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />
                )}
                <span>Soothing UI &amp; Tick Sounds</span>
              </span>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const nextSound = settings.soundEnabled === false;
                    setSoundEffectsEnabled(nextSound);
                    onUpdateSettings({ soundEnabled: nextSound });
                  }}
                  className={`inline-flex flex-1 items-center justify-between rounded-xl px-4 py-2.5 text-xs font-bold ${
                    settings.soundEnabled !== false ? 'uw-btn-3d' : 'uw-btn-3d-soft border'
                  }`}
                >
                  <span>
                    {settings.soundEnabled !== false
                      ? 'Soothing Ticks & Welcome Chime Enabled'
                      : 'UI Sounds Muted'}
                  </span>
                  <span>{settings.soundEnabled !== false ? 'ON' : 'OFF'}</span>
                </button>
                <button
                  type="button"
                  data-sound-custom="true"
                  onClick={() => {
                    setSoundEffectsEnabled(true);
                    if (settings.soundEnabled === false) {
                      onUpdateSettings({ soundEnabled: true });
                    }
                    void playProceedSound();
                  }}
                  className="uw-btn-3d-soft inline-flex items-center gap-1.5 rounded-xl border px-4 py-2.5 text-xs font-bold"
                >
                  <Volume2 className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />
                  <span>Test Chime</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Section 3: Trip Data Backup */}
        <div className="uw-panel-3d space-y-5 rounded-2xl border-2 p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-base font-bold">
                3. Trip Data Backup
              </h2>
              <p className="mt-0.5 text-xs" style={{ color: 'var(--muted)' }}>
                Download a JSON copy of your {trips.length} saved trip plan(s).
              </p>
            </div>

            <button
              type="button"
              onClick={handleExportTrips}
              className="uw-btn-3d inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold"
            >
              <Download className="h-4 w-4" />
              <span>Export Trips Backup</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
