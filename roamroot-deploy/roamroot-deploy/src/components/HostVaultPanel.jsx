import { useMemo, useState } from 'react';
import {
  Crown,
  Database,
  Download,
  RefreshCw,
  Search,
  User,
  Users,
  BookmarkCheck,
  ShieldAlert,
  Mail,
  ChevronDown,
  ChevronRight,
  Phone,
  MapPin,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { getHostMasterVaultData, isHostEmail } from '../utils/authStorage';

function formatShortDate(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

export default function HostVaultPanel({
  requesterEmail = '',
  refreshTrigger = 0,
  onNotify = () => {},
}) {
  const isHost = isHostEmail(requesterEmail);
  const [manualNonce, setManualNonce] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedEmail, setExpandedEmail] = useState(requesterEmail);
  const [vaultView, setVaultView] = useState('profiles'); // 'profiles' | 'security'

  const vault = useMemo(() => {
    if (!isHost) return null;
    // refreshTrigger & manualNonce ensure live re-read when accounts/trips/logs update
    void refreshTrigger;
    void manualNonce;
    return getHostMasterVaultData(requesterEmail);
  }, [isHost, requesterEmail, refreshTrigger, manualNonce]);

  if (!isHost || !vault?.ok) {
    return null;
  }

  const query = searchTerm.trim().toLowerCase();
  const filteredAccounts = vault.accounts.filter((entry) => {
    if (!query) return true;
    const p = entry.profile || {};
    const hay = [
      entry.email,
      p.name,
      p.city,
      p.phone,
      p.role,
      ...entry.trips.map((t) => t.title),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return hay.includes(query);
  });

  const handleExportMasterBackup = () => {
    try {
      const payload = JSON.stringify(vault, null, 2);
      const blob = new Blob([payload], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `roamroot-host-master-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onNotify({
        type: 'success',
        title: 'Host Backup Exported',
        message: `Downloaded complete backup of ${vault.totalProfiles} profile(s) and ${vault.totalTrips} trip(s).`,
      });
    } catch {
      onNotify({
        type: 'error',
        title: 'Export Failed',
        message: 'Could not export master Host backup in this browser.',
      });
    }
  };

  return (
    <section
      aria-label="Host Master Data Vault"
      className="uw-panel-3d uw-animate-enter space-y-5 rounded-2xl border-2 p-6"
    >
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b pb-4 sm:flex-row sm:items-center" style={{ borderColor: 'var(--card-border)' }}>
        <div>
          <div
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-extrabold uppercase"
            style={{
              borderColor: 'var(--card-border)',
              backgroundColor: 'color-mix(in srgb, var(--primary) 18%, transparent)',
              color: 'var(--primary)',
            }}
          >
            <Crown className="h-3.5 w-3.5" />
            <span>Host-Only Master Data Access</span>
          </div>
          <h2 className="font-display mt-2 flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <Database className="h-5 w-5" style={{ color: 'var(--primary)' }} />
            <span>All Profiles, Trips &amp; Security Vault</span>
          </h2>
          <p className="mt-1 text-xs" style={{ color: 'var(--muted)' }}>
            Visible exclusively to sole Host <strong>{requesterEmail}</strong>. Inspect all saved
            User profiles, trip checklists, settings, and security activity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setManualNonce((n) => n + 1);
              onNotify({
                type: 'info',
                title: 'Vault Refreshed',
                message: 'Reloaded latest data from all stored profiles.',
              });
            }}
            className="uw-btn-3d-soft inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh Vault</span>
          </button>

          <button
            type="button"
            onClick={handleExportMasterBackup}
            className="uw-btn-3d inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export All Data (JSON)</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="uw-card-3d rounded-xl border p-3.5">
          <div className="text-[11px] font-bold uppercase" style={{ color: 'var(--muted)' }}>
            Total Profiles
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-xl font-extrabold" style={{ color: 'var(--primary)' }}>
            <Users className="h-5 w-5" />
            <span>{vault.totalProfiles}</span>
          </div>
          <div className="text-[11px]" style={{ color: 'var(--muted)' }}>
            1 Host · {vault.totalUsers} User(s)
          </div>
        </div>

        <div className="uw-card-3d rounded-xl border p-3.5">
          <div className="text-[11px] font-bold uppercase" style={{ color: 'var(--muted)' }}>
            All Trips Stored
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-xl font-extrabold" style={{ color: 'var(--secondary)' }}>
            <BookmarkCheck className="h-5 w-5" />
            <span>{vault.totalTrips}</span>
          </div>
          <div className="text-[11px]" style={{ color: 'var(--muted)' }}>
            Across all accounts
          </div>
        </div>

        <div className="uw-card-3d rounded-xl border p-3.5">
          <div className="text-[11px] font-bold uppercase" style={{ color: 'var(--muted)' }}>
            Email Dispatches
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-xl font-extrabold" style={{ color: 'var(--primary)' }}>
            <Mail className="h-5 w-5" />
            <span>{vault.emailOutbox.length}</span>
          </div>
          <div className="text-[11px]" style={{ color: 'var(--muted)' }}>
            Outbox records
          </div>
        </div>

        <div className="uw-card-3d rounded-xl border p-3.5">
          <div className="text-[11px] font-bold uppercase" style={{ color: 'var(--muted)' }}>
            Security Events
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-xl font-extrabold" style={{ color: 'var(--secondary)' }}>
            <ShieldAlert className="h-5 w-5" />
            <span>{vault.securityAudit.length}</span>
          </div>
          <div className="text-[11px]" style={{ color: 'var(--muted)' }}>
            Account audit trail
          </div>
        </div>
      </div>

      {/* View Switcher & Search */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div
          className="inline-grid grid-cols-2 gap-1.5 rounded-xl border p-1"
          style={{ borderColor: 'var(--card-border)' }}
        >
          <button
            type="button"
            onClick={() => setVaultView('profiles')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-bold ${
              vaultView === 'profiles' ? 'uw-btn-3d' : 'uw-btn-3d-soft'
            }`}
          >
            All Profiles &amp; Trips ({vault.totalProfiles})
          </button>
          <button
            type="button"
            onClick={() => setVaultView('security')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-bold ${
              vaultView === 'security' ? 'uw-btn-3d' : 'uw-btn-3d-soft'
            }`}
          >
            Security &amp; Activity Log ({vault.securityAudit.length})
          </button>
        </div>

        {vaultView === 'profiles' && (
          <div className="relative sm:w-72">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2"
              style={{ color: 'var(--muted)' }}
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter profiles, emails, trips..."
              className="w-full rounded-xl border py-2 pr-3 pl-8 text-xs font-semibold focus:outline-none"
            />
          </div>
        )}
      </div>

      {vaultView === 'profiles' ? (
        <div className="space-y-3">
          {filteredAccounts.length === 0 ? (
            <div className="rounded-xl border p-6 text-center text-xs" style={{ borderColor: 'var(--card-border)', color: 'var(--muted)' }}>
              No matching profiles found.
            </div>
          ) : (
            filteredAccounts.map((entry) => {
              const p = entry.profile || {};
              const expanded = expandedEmail === entry.email;
              return (
                <div
                  key={entry.email}
                  className="uw-card-3d overflow-hidden rounded-xl border"
                  style={{ borderColor: 'var(--card-border)' }}
                >
                  <button
                    type="button"
                    onClick={() => setExpandedEmail(expanded ? null : entry.email)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border"
                        style={{
                          borderColor: entry.isHost ? 'var(--primary)' : 'var(--secondary)',
                          backgroundColor: 'color-mix(in srgb, var(--surface) 75%, transparent)',
                        }}
                      >
                        {p.photoDataUrl ? (
                          <img src={p.photoDataUrl} alt={p.name} className="h-full w-full object-cover" />
                        ) : (
                          <span className="font-display text-base font-extrabold" style={{ color: entry.isHost ? 'var(--primary)' : 'var(--secondary)' }}>
                            {(p.name || 'U').charAt(0).toUpperCase()}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-sm font-extrabold">{p.name}</span>
                          <span
                            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase"
                            style={{
                              backgroundColor: entry.isHost
                                ? 'color-mix(in srgb, var(--primary) 22%, transparent)'
                                : 'color-mix(in srgb, var(--secondary) 18%, transparent)',
                              color: entry.isHost ? 'var(--primary)' : 'var(--secondary)',
                            }}
                          >
                            {entry.isHost ? <Crown className="h-3 w-3" /> : <User className="h-3 w-3" />}
                            <span>{p.role}</span>
                          </span>
                        </div>
                        <div className="truncate text-xs" style={{ color: 'var(--muted)' }}>
                          {entry.email} · {entry.trips.length} trip(s) · {p.city || 'City not set'}
                        </div>
                      </div>
                    </div>

                    <span style={{ color: 'var(--primary)' }}>
                      {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                    </span>
                  </button>

                  {expanded && (
                    <div
                      className="space-y-4 border-t px-4 py-4 text-xs"
                      style={{
                        borderColor: 'var(--card-border)',
                        backgroundColor: 'color-mix(in srgb, var(--bg) 50%, var(--surface))',
                      }}
                    >
                      {/* Profile Details Grid */}
                      <div className="grid gap-2.5 sm:grid-cols-3">
                        <div>
                          <span className="font-bold uppercase" style={{ color: 'var(--muted)' }}>
                            Contact &amp; Location
                          </span>
                          <div className="mt-1 space-y-1">
                            <div className="flex items-center gap-1.5">
                              <Phone className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />
                              <span>{p.phone || 'Not provided'}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <MapPin className="h-3.5 w-3.5" style={{ color: 'var(--secondary)' }} />
                              <span>{p.city || 'Not provided'}</span>
                            </div>
                            <div>Emergency: {p.emergencyContact || 'Not set'}</div>
                          </div>
                        </div>

                        <div>
                          <span className="font-bold uppercase" style={{ color: 'var(--muted)' }}>
                            Travel Preferences
                          </span>
                          <div className="mt-1 space-y-1">
                            <div>Style: <strong>{p.travelStyle || 'Solo Explorer'}</strong></div>
                            <div>Dietary: <strong>{p.dietaryPreference || 'Any'}</strong></div>
                            <div>Language: <strong>{p.preferredLanguage || 'English'}</strong></div>
                            {p.accessibilityNote && <div>Access: {p.accessibilityNote}</div>}
                          </div>
                        </div>

                        <div>
                          <span className="font-bold uppercase" style={{ color: 'var(--muted)' }}>
                            Account &amp; Security State
                          </span>
                          <div className="mt-1 space-y-1">
                            <div className="flex items-center gap-1">
                              <Clock className="h-3 w-3" style={{ color: 'var(--primary)' }} />
                              <span>Saved: {formatShortDate(p.updatedAt)}</span>
                            </div>
                            <div>
                              Password Changed: {p.passwordUpdatedAt ? formatShortDate(p.passwordUpdatedAt) : 'Initial password'}
                            </div>
                            <div>
                              Settings: {entry.settings?.theme || 'light'} · {entry.settings?.distanceUnit || 'km'} · {entry.currencyCode}
                            </div>
                          </div>
                        </div>
                      </div>

                      {p.bio && (
                        <div className="rounded-lg border px-3 py-2" style={{ borderColor: 'var(--card-border)' }}>
                          <span className="font-bold uppercase" style={{ color: 'var(--muted)' }}>
                            Bio:{' '}
                          </span>
                          <span>{p.bio}</span>
                        </div>
                      )}

                      {/* Trips owned by this account */}
                      <div>
                        <div className="mb-2 font-bold uppercase" style={{ color: 'var(--muted)' }}>
                          Saved Trip Plans ({entry.trips.length})
                        </div>
                        {entry.trips.length === 0 ? (
                          <div style={{ color: 'var(--muted)' }}>No saved trips yet.</div>
                        ) : (
                          <div className="grid gap-2 sm:grid-cols-2">
                            {entry.trips.map((trip) => {
                              const totalStops = 2 + (trip.visitingPlaces?.length || 0);
                              const doneStops =
                                (trip.start?.checked ? 1 : 0) +
                                (trip.end?.checked ? 1 : 0) +
                                (trip.visitingPlaces || []).filter((vp) => vp?.checked).length;
                              return (
                                <div
                                  key={trip.id}
                                  className="rounded-lg border p-3"
                                  style={{ borderColor: 'var(--card-border)' }}
                                >
                                  <div className="flex items-center justify-between gap-2 font-bold">
                                    <span className="truncate">{trip.title}</span>
                                    <span
                                      className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px]"
                                      style={{
                                        backgroundColor: 'color-mix(in srgb, var(--primary) 16%, transparent)',
                                        color: 'var(--primary)',
                                      }}
                                    >
                                      <CheckCircle2 className="h-3 w-3" />
                                      {doneStops}/{totalStops}
                                    </span>
                                  </div>
                                  <div className="mt-1 truncate text-[11px]" style={{ color: 'var(--muted)' }}>
                                    {trip.start?.name || 'Start'} → {(trip.visitingPlaces || []).length} stop(s) →{' '}
                                    {trip.end?.name || 'Destination'}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Website Emails Sent (From Official Website Address) */}
          <div className="rounded-xl border p-4" style={{ borderColor: 'var(--card-border)' }}>
            <h3 className="font-display text-sm font-bold">
              Website Email Dispatches ({vault.emailOutbox.length})
            </h3>
            <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1 text-xs">
              {vault.emailOutbox.length === 0 ? (
                <div style={{ color: 'var(--muted)' }}>No website emails dispatched yet.</div>
              ) : (
                vault.emailOutbox.map((mail) => (
                  <div
                    key={mail.id}
                    className="rounded-lg border p-2.5"
                    style={{ borderColor: 'var(--card-border)' }}
                  >
                    <div className="flex items-center justify-between gap-2 font-bold">
                      <span className="truncate">To: {mail.to}</span>
                      <span className="shrink-0 font-mono" style={{ color: 'var(--primary)' }}>
                        {mail.eventType || 'Email'}
                      </span>
                    </div>
                    <div className="mt-0.5 truncate text-[11px]" style={{ color: 'var(--muted)' }}>
                      From: {mail.fromEmail || 'roamroots.official@gmail.com'} · {mail.subject}
                    </div>
                    <div className="mt-0.5 text-[10px]" style={{ color: 'var(--muted)' }}>
                      {mail.deliveryMode} · {formatShortDate(mail.sentAt)}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Security Audit Trail */}
          <div className="rounded-xl border p-4" style={{ borderColor: 'var(--card-border)' }}>
            <h3 className="font-display text-sm font-bold">Security Audit Trail ({vault.securityAudit.length})</h3>
            <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1 text-xs">
              {vault.securityAudit.length === 0 ? (
                <div style={{ color: 'var(--muted)' }}>No security events recorded yet.</div>
              ) : (
                vault.securityAudit.map((evt) => (
                  <div
                    key={evt.id}
                    className="rounded-lg border p-2.5"
                    style={{ borderColor: 'var(--card-border)' }}
                  >
                    <div className="flex items-center justify-between gap-2 font-bold">
                      <span style={{ color: evt.type.includes('FAIL') || evt.type.includes('REJECT') ? '#ef4444' : 'var(--secondary)' }}>
                        {evt.type}
                      </span>
                      <span className="text-[10px]" style={{ color: 'var(--muted)' }}>
                        {formatShortDate(evt.timestamp)}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px]" style={{ color: 'var(--muted)' }}>
                      {evt.email} — {evt.detail}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
