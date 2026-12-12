import { STARTER_TRIPS } from '../data/starterTrips';
import { STARTER_OPINIONS } from '../data/communityOpinions';

export const ACCOUNTS_STORAGE_KEY = 'roamroot_accounts_v1';
export const SESSION_STORAGE_KEY = 'roamroot_active_session_v1';
export const HOST_CONFIG_STORAGE_KEY = 'roamroot_host_config_v1';
export const HOST_ALWAYS_LOGGED_IN_KEY = 'roamroot_host_always_logged_in_v1';
export const EMAIL_OUTBOX_STORAGE_KEY = 'roamroot_email_outbox_v1';
export const SECURITY_AUDIT_STORAGE_KEY = 'roamroot_security_audit_v1';

// Official Website Business Sender + Pre-Seeded Sole Host Account
export const OFFICIAL_SENDER_NAME = 'RoamRoot Official';
export const OFFICIAL_SENDER_EMAIL = 'roamroots.official@gmail.com';
export const DEFAULT_HOST_OWNER_ALIAS = 'roamroots.official.gmail.com';
export const DEFAULT_HOST_OWNER_EMAIL = 'roamroots.official@gmail.com';
export const DEFAULT_HOST_OWNER_NAME = 'Parth Yennawar';
export const DEFAULT_HOST_PASSWORD_HASH =
  'sha256_aea88c10e1e421512e58392d0d11174ca3d005bfebbfa74c7ae56bed8af683f5';
export const HOST_OWNER_EMAIL = DEFAULT_HOST_OWNER_EMAIL;
export const HOST_OWNER_NAME = DEFAULT_HOST_OWNER_NAME;
export const HOST_OWNER_ROLE = 'Host & Owner';
export const USER_ROLE = 'User';

export function normalizeLoginEmail(rawEmail) {
  const cleaned = (rawEmail || '').trim().toLowerCase();
  if (cleaned === DEFAULT_HOST_OWNER_ALIAS) {
    return DEFAULT_HOST_OWNER_EMAIL;
  }
  return cleaned;
}

export const DEFAULT_USER_SETTINGS = {
  theme: 'light', // 'light' (#09 Cappadocia Default) | 'dark' (#07 Obsidian)
  motionPaused: false,
  backdropIntensity: 100,
  animationPower: 'royal', // 'royal' (slower powerful) | 'normal' | 'reduced'
  distanceUnit: 'km', // 'km' | 'mi'
  defaultTransportMode: 'cheapest',
  notificationsEnabled: true,
  soundEnabled: true,
};

export function getHostConfig() {
  const saved = readJsonMap(HOST_CONFIG_STORAGE_KEY, null);
  const email = saved?.customChanged
    ? normalizeLoginEmail(saved.email || DEFAULT_HOST_OWNER_EMAIL)
    : DEFAULT_HOST_OWNER_EMAIL;
  const name = saved?.customChanged
    ? (saved.name || DEFAULT_HOST_OWNER_NAME).trim() || DEFAULT_HOST_OWNER_NAME
    : DEFAULT_HOST_OWNER_NAME;
  return { email, name, customChanged: Boolean(saved?.customChanged) };
}

export function getHostEmail() {
  return getHostConfig().email;
}

export function getHostName() {
  return getHostConfig().name;
}

export function isHostEmail(email) {
  return normalizeLoginEmail(email) === getHostEmail();
}

export function resolveAccountRole(email) {
  return isHostEmail(email) ? HOST_OWNER_ROLE : USER_ROLE;
}

export function normalizePhoneDigits(phone) {
  return String(phone || '').replace(/\D/g, '');
}

export function phonesMatch(enteredPhone, savedPhone) {
  const a = normalizePhoneDigits(enteredPhone);
  const b = normalizePhoneDigits(savedPhone);
  if (a.length < 7 || b.length < 7) return false;
  if (a === b) return true;
  if (a.length >= 10 && b.length >= 10) {
    return a.slice(-10) === b.slice(-10);
  }
  return false;
}

function normalizeAccountRecord(rawEmail, acc) {
  const normEmail = (rawEmail || acc?.email || '').trim().toLowerCase();
  if (!normEmail || !acc || typeof acc !== 'object') return null;
  const host = isHostEmail(normEmail);
  return {
    ...acc,
    email: normEmail,
    profile: {
      phone: '',
      photoDataUrl: '',
      city: '',
      travelStyle: 'Solo Explorer',
      emergencyContact: '',
      preferredLanguage: 'English',
      dietaryPreference: 'Any',
      accessibilityNote: '',
      bio: '',
      passwordUpdatedAt: '',
      ...(acc.profile || {}),
      name: acc.profile?.name || (host ? getHostName() : 'Traveler'),
      email: normEmail,
      role: host ? HOST_OWNER_ROLE : USER_ROLE,
    },
  };
}

function simpleSyncHash(str) {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i += 1) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `rr_${(4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16)}`;
}

export async function hashPassword(password) {
  const salted = `roamroot_salt_2026::${password}`;
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const encoded = new TextEncoder().encode(salted);
      const buf = await crypto.subtle.digest('SHA-256', encoded);
      const hex = Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      return `sha256_${hex}`;
    }
  } catch {
    // Fallback to synchronous hash when crypto.subtle is unavailable
  }
  return simpleSyncHash(salted);
}

function readJsonMap(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJsonValue(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage errors
  }
}

function appendSecurityAudit(entry) {
  const log = readJsonMap(SECURITY_AUDIT_STORAGE_KEY, []);
  const safeLog = Array.isArray(log) ? log : [];
  const next = [
    {
      id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      ...entry,
    },
    ...safeLog,
  ].slice(0, 60);
  writeJsonValue(SECURITY_AUDIT_STORAGE_KEY, next);
  return next;
}

export function getSecurityAuditLog(email = null) {
  const log = readJsonMap(SECURITY_AUDIT_STORAGE_KEY, []);
  if (!Array.isArray(log)) return [];
  if (!email) return log;
  const norm = email.trim().toLowerCase();
  return log.filter((item) => (item.email || '').toLowerCase() === norm);
}

export function getEmailOutbox(email = null) {
  const items = readJsonMap(EMAIL_OUTBOX_STORAGE_KEY, []);
  if (!Array.isArray(items)) return [];
  if (!email) return items;
  const norm = email.trim().toLowerCase();
  return items.filter((item) => (item.to || '').toLowerCase() === norm);
}

/**
 * Ensures the sole Host account is always pre-seeded in storage (without overwriting
 * an existing Host account or custom Host transfer). Strictly 1 Host allowed.
 */
export function ensureDefaultHostAccount() {
  const hostCfg = getHostConfig();
  const hostEmail = hostCfg.email;
  const parsed = readJsonMap(ACCOUNTS_STORAGE_KEY, {});
  const safeMap =
    parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? { ...parsed } : {};

  if (!safeMap[hostEmail] && !hostCfg.customChanged) {
    const now = new Date().toISOString();
    safeMap[hostEmail] = {
      email: hostEmail,
      passwordHash: DEFAULT_HOST_PASSWORD_HASH,
      profile: {
        name: hostCfg.name,
        email: hostEmail,
        role: HOST_OWNER_ROLE,
        phone: '',
        photoDataUrl: '',
        city: '',
        travelStyle: 'Solo Explorer',
        dietaryPreference: 'Any',
        accessibilityNote: '',
        emergencyContact: '',
        preferredLanguage: 'English',
        bio: '',
        passwordUpdatedAt: '',
        createdAt: now,
        updatedAt: now,
      },
      data: {
        trips: STARTER_TRIPS,
        opinions: STARTER_OPINIONS,
        settings: { ...DEFAULT_USER_SETTINGS },
        currencyCode: 'USD',
      },
    };
    writeJsonValue(ACCOUNTS_STORAGE_KEY, safeMap);
  }

  return safeMap;
}

/**
 * Loads all registered accounts and enforces the single-host role rule:
 * only the active Host email gets 'Host & Owner'; every other email is strictly 'User'.
 */
export function loadAccounts() {
  const parsed = ensureDefaultHostAccount();
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};

  const normalized = {};
  Object.entries(parsed).forEach(([key, acc]) => {
    const clean = normalizeAccountRecord(key, acc);
    if (clean) {
      normalized[clean.email] = clean;
    }
  });
  return normalized;
}

export function saveAccounts(accountsMap) {
  const cleanMap = {};
  if (accountsMap && typeof accountsMap === 'object') {
    Object.entries(accountsMap).forEach(([key, acc]) => {
      const clean = normalizeAccountRecord(key, acc);
      if (clean) {
        cleanMap[clean.email] = clean;
      }
    });
  }
  writeJsonValue(ACCOUNTS_STORAGE_KEY, cleanMap);
}

export function hasHostAccount() {
  return Boolean(loadAccounts()[getHostEmail()]);
}

/**
 * Allows the sole Host to update/transfer the Host identity (1 Host only).
 * If switching to an existing User email, promotes that account and demotes old Host to User;
 * if switching to a brand new email, migrates the Host account cleanly to the new email.
 */
export function changeHostProfileIdentity({ currentHostEmail, nextName, nextEmail }) {
  const currNorm = normalizeLoginEmail(currentHostEmail);
  const nextEmailNorm = normalizeLoginEmail(nextEmail);
  const cleanName = (nextName || '').trim();

  if (!isHostEmail(currNorm)) {
    return {
      ok: false,
      error: 'Only the active Host & Owner can modify the sole Host profile.',
    };
  }
  if (!cleanName) {
    return { ok: false, error: 'Host full name cannot be empty.' };
  }
  if (!nextEmailNorm || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmailNorm)) {
    return { ok: false, error: 'Please enter a valid Email ID for the Host profile.' };
  }

  const accounts = loadAccounts();
  const oldAcc = accounts[currNorm];
  if (!oldAcc) {
    return { ok: false, error: 'Current Host account record not found.' };
  }

  const nowIso = new Date().toISOString();
  writeJsonValue(HOST_CONFIG_STORAGE_KEY, {
    email: nextEmailNorm,
    name: cleanName,
    customChanged: true,
  });

  if (nextEmailNorm === currNorm) {
    accounts[currNorm] = {
      ...oldAcc,
      email: currNorm,
      profile: {
        ...oldAcc.profile,
        name: cleanName,
        email: currNorm,
        role: HOST_OWNER_ROLE,
        updatedAt: nowIso,
      },
    };
  } else if (accounts[nextEmailNorm]) {
    // Promote target account to Sole Host and demote previous Host strictly to User
    const targetOld = accounts[nextEmailNorm];
    accounts[nextEmailNorm] = {
      ...targetOld,
      email: nextEmailNorm,
      profile: {
        ...targetOld.profile,
        name: cleanName,
        email: nextEmailNorm,
        role: HOST_OWNER_ROLE,
        updatedAt: nowIso,
      },
    };
    accounts[currNorm] = {
      ...oldAcc,
      email: currNorm,
      profile: {
        ...oldAcc.profile,
        email: currNorm,
        role: USER_ROLE,
        updatedAt: nowIso,
      },
    };
  } else {
    // Migrate Host profile to the new email so strictly 1 Host exists
    delete accounts[currNorm];
    accounts[nextEmailNorm] = {
      ...oldAcc,
      email: nextEmailNorm,
      profile: {
        ...oldAcc.profile,
        name: cleanName,
        email: nextEmailNorm,
        role: HOST_OWNER_ROLE,
        updatedAt: nowIso,
      },
    };
  }

  saveAccounts(accounts);
  setActiveSessionEmail(nextEmailNorm);

  appendSecurityAudit({
    type: 'HOST_PROFILE_CHANGED',
    email: nextEmailNorm,
    role: HOST_OWNER_ROLE,
    detail: `Sole Host updated from ${currNorm} to ${nextEmailNorm} (${cleanName}). Strictly 1 Host allowed.`,
  });

  return {
    ok: true,
    account: loadAccounts()[nextEmailNorm],
    hostConfig: { email: nextEmailNorm, name: cleanName },
  };
}

export function getActiveSessionEmail() {
  try {
    const email = localStorage.getItem(SESSION_STORAGE_KEY);
    return email ? email.trim().toLowerCase() : null;
  } catch {
    return null;
  }
}

export function setActiveSessionEmail(email) {
  try {
    const norm = (email || '').trim().toLowerCase();
    if (norm) {
      localStorage.setItem(SESSION_STORAGE_KEY, norm);
    } else {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function isHostAlwaysLoggedIn() {
  try {
    return localStorage.getItem(HOST_ALWAYS_LOGGED_IN_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setHostAlwaysLoggedIn(enabled) {
  try {
    if (enabled) {
      localStorage.setItem(HOST_ALWAYS_LOGGED_IN_KEY, 'true');
    } else {
      localStorage.removeItem(HOST_ALWAYS_LOGGED_IN_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export async function registerAccount({
  email,
  password,
  name,
  phone = '',
  photoDataUrl = '',
  city = '',
  travelStyle = 'Solo Explorer',
  dietaryPreference = 'Any',
  preferredLanguage = 'English',
  emergencyContact = '',
  initialTrips = STARTER_TRIPS,
  initialOpinions = STARTER_OPINIONS,
  initialSettings = DEFAULT_USER_SETTINGS,
  currencyCode = 'USD',
}) {
  const normEmail = normalizeLoginEmail(email);
  if (!normEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normEmail)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (!password || password.length < 4) {
    return { ok: false, error: 'Password must be at least 4 characters long.' };
  }

  const host = isHostEmail(normEmail);
  const hostEmail = getHostEmail();
  const cleanName = (name || '').trim() || (host ? getHostName() : '');
  if (!cleanName) {
    return { ok: false, error: 'Please enter your full name.' };
  }

  const accounts = loadAccounts();
  if (accounts[normEmail]) {
    return {
      ok: false,
      error: host
        ? `The sole Host & Owner profile (${hostEmail}) is already registered — only 1 Host is allowed. Please use Host Login.`
        : 'An account with this email ID already exists. Please log in as User instead.',
    };
  }

  const passwordHash = await hashPassword(password);
  const now = new Date().toISOString();

  const newAccount = {
    email: normEmail,
    passwordHash,
    profile: {
      name: cleanName,
      email: normEmail,
      role: host ? HOST_OWNER_ROLE : USER_ROLE,
      phone: phone.trim(),
      photoDataUrl,
      city: city.trim(),
      travelStyle,
      dietaryPreference,
      accessibilityNote: '',
      emergencyContact: emergencyContact.trim(),
      preferredLanguage: preferredLanguage.trim() || 'English',
      bio: '',
      passwordUpdatedAt: '',
      createdAt: now,
      updatedAt: now,
    },
    data: {
      trips: Array.isArray(initialTrips) ? initialTrips : STARTER_TRIPS,
      opinions: Array.isArray(initialOpinions) ? initialOpinions : STARTER_OPINIONS,
      settings: { ...DEFAULT_USER_SETTINGS, ...initialSettings },
      currencyCode,
    },
  };

  accounts[normEmail] = newAccount;
  saveAccounts(accounts);
  appendSecurityAudit({
    type: 'ACCOUNT_CREATED',
    email: normEmail,
    role: newAccount.profile.role,
    detail: `Created ${newAccount.profile.role} profile.`,
  });
  void dispatchWebsiteEmail({
    to: normEmail,
    accountEmail: normEmail,
    recipientName: cleanName,
    subject: 'Welcome to RoamRoot — Your Profile is Ready',
    body: `Hello ${cleanName}, welcome to RoamRoot! Your ${newAccount.profile.role} profile (${normEmail}) has been created cleanly from ${OFFICIAL_SENDER_EMAIL}.`,
    eventType: 'WELCOME_EMAIL',
    webhookUrl: initialSettings?.emailRelayWebhookUrl || '',
  });
  return { ok: true, account: newAccount };
}

export async function loginAccount({ identifier, email, password, expectedRole = null }) {
  const loginId = (identifier ?? email ?? '').trim();
  if (!loginId || !password) {
    return { ok: false, error: 'Please enter both Email ID and password.' };
  }

  const found = findAccountForLogin({ identifier: loginId, expectedRole });
  if (!found.ok) return found;

  const existing = found.account;
  const enteredHash = await hashPassword(password);
  if (enteredHash !== existing.passwordHash) {
    appendSecurityAudit({
      type: 'LOGIN_FAILED',
      email: existing.email,
      role: existing.profile?.role,
      detail: 'Incorrect password attempt during login.',
    });
    return { ok: false, error: 'Incorrect password. Please try again.' };
  }

  const cleanAccount = normalizeAccountRecord(existing.email, existing);
  setActiveSessionEmail(existing.email);
  if (isHostEmail(existing.email)) {
    setHostAlwaysLoggedIn(true);
  }
  appendSecurityAudit({
    type: 'LOGIN_SUCCESS',
    email: existing.email,
    role: cleanAccount.profile.role,
    detail: `Signed in as ${cleanAccount.profile.role}.`,
  });
  return { ok: true, account: cleanAccount, usedPhone: found.usedPhone };
}

export function updateAccountData(email, patchFn) {
  const normEmail = (email || '').trim().toLowerCase();
  if (!normEmail) return null;
  const accounts = loadAccounts();
  const existing = accounts[normEmail];
  if (!existing) return null;

  const updated = patchFn(existing);
  const safeUpdated = normalizeAccountRecord(normEmail, updated);
  accounts[normEmail] = safeUpdated;
  saveAccounts(accounts);
  return safeUpdated;
}

function escapeEmailHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildRoamRootsHtmlEmail({
  subject = 'RoamRoots Notification',
  recipientName = 'Traveler',
  body = '',
  eventType = 'WEBSITE_EMAIL',
}) {
  const safeSubject = escapeEmailHtml(subject);
  const safeName = escapeEmailHtml(recipientName || 'Traveler');
  const safeBody = escapeEmailHtml(body).replace(/\r?\n/g, '<br />');
  const safeBadge = escapeEmailHtml(String(eventType || 'NOTIFICATION').replace(/_/g, ' '));

  return `<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#FFF7ED;font-family:Arial,Helvetica,sans-serif;color:#291811;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#FFFFFF;border-radius:18px;border:2px solid #FDBA74;overflow:hidden;">
      <tr>
        <td style="padding:20px 24px;background:linear-gradient(135deg,#EA580C,#F59E0B);color:#FFFFFF;">
          <div style="font-size:11px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;opacity:0.9;">RoamRoots Travel Guide &amp; Trip Planner</div>
          <h1 style="margin:6px 0 0;font-size:20px;line-height:1.3;">${safeSubject}</h1>
        </td>
      </tr>
      <tr>
        <td style="padding:24px;">
          <div style="display:inline-block;padding:4px 10px;border-radius:999px;background:#FEF3C7;color:#92400E;font-size:10px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;">${safeBadge}</div>
          <p style="margin:14px 0 10px;font-size:14px;line-height:1.6;">Hello <strong>${safeName}</strong>,</p>
          <p style="margin:0 0 12px;font-size:14px;line-height:1.65;color:#43281C;">${safeBody}</p>
          <hr style="border:none;border-top:1px solid #FED7AA;margin:20px 0;" />
          <p style="margin:0;font-size:11px;line-height:1.5;color:#7C5E52;">
            Sent by <strong>RoamRoots Official</strong> (${OFFICIAL_SENDER_EMAIL}) · Owner: Parth Yennawar
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

/**
 * Unified website email dispatcher:
 * Always sends from OFFICIAL_SENDER_EMAIL (roamroots.official@gmail.com), records to
 * EMAIL_OUTBOX_STORAGE_KEY, and POSTs a branded RoamRoots HTML email to /api/send-email.
 */
export async function dispatchWebsiteEmail({
  to,
  accountEmail = '',
  recipientName = '',
  subject,
  body,
  eventType = 'WEBSITE_EMAIL',
  webhookUrl = '',
}) {
  const cleanTo = (to || '').trim();
  const normAccount = (accountEmail || cleanTo).trim().toLowerCase();
  const nowIso = new Date().toISOString();
  const expiresAt = Date.now() + 10 * 60 * 1000;
  const customWebhook = (webhookUrl || '').trim();
  const hasCustomWebhook = /^https?:\/\//i.test(customWebhook);
  const canCallLocalRelay = typeof window !== 'undefined' && typeof fetch === 'function';
  const endpoint = hasCustomWebhook ? customWebhook : canCallLocalRelay ? '/api/send-email' : '';
  const htmlTemplate = buildRoamRootsHtmlEmail({
    subject,
    recipientName: recipientName || normAccount,
    body,
    eventType,
  });

  const outboxEntry = {
    id: `mail-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    from: `${OFFICIAL_SENDER_NAME} <${OFFICIAL_SENDER_EMAIL}>`,
    fromEmail: OFFICIAL_SENDER_EMAIL,
    to: cleanTo || normAccount,
    accountEmail: normAccount,
    recipientName: recipientName || normAccount,
    subject,
    body,
    eventType,
    sentAt: nowIso,
    expiresAt,
    smtpDelivered: false,
    deliveryError: '',
    deliveryMode: hasCustomWebhook
      ? 'Custom Webhook Relay'
      : 'Website Dispatch (Checking Nodemailer Relay)',
  };

  let webhookDelivered = false;
  let smtpDelivered = false;
  let deliveryError = '';

  if (endpoint) {
    try {
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: OFFICIAL_SENDER_EMAIL,
          fromName: OFFICIAL_SENDER_NAME,
          to: outboxEntry.to,
          email: normAccount,
          name: outboxEntry.recipientName,
          subject,
          message: body,
          html: htmlTemplate,
          eventType,
        }),
      });
      const json = await resp.json().catch(() => null);
      if (hasCustomWebhook) {
        webhookDelivered = resp.ok && (json ? json.ok !== false : true);
        smtpDelivered = webhookDelivered;
        outboxEntry.deliveryMode = webhookDelivered
          ? 'Webhook Relay Delivered'
          : 'Webhook Relay Failed (Saved in Browser Inbox)';
        if (!webhookDelivered) {
          deliveryError = json?.error || `Webhook HTTP ${resp.status}`;
        }
      } else {
        smtpDelivered = Boolean(resp.ok && json?.ok);
        webhookDelivered = smtpDelivered;
        if (smtpDelivered) {
          outboxEntry.deliveryMode = `Gmail SMTP Delivered (${OFFICIAL_SENDER_EMAIL})`;
        } else {
          deliveryError =
            json?.error ||
            'GMAIL_USER / GMAIL_APP_PASSWORD could not authenticate — saved in Browser Inbox.';
          outboxEntry.deliveryMode = 'Browser Dispatch Fallback';
        }
      }
    } catch {
      webhookDelivered = false;
      smtpDelivered = false;
      deliveryError = 'Could not reach /api/send-email relay server; saved in Browser Dispatch Inbox.';
      outboxEntry.deliveryMode = 'Browser Dispatch Fallback';
    }
  } else {
    outboxEntry.deliveryMode = 'Browser Dispatch Fallback';
    deliveryError = 'No server relay active in current context.';
  }

  outboxEntry.smtpDelivered = smtpDelivered;
  outboxEntry.deliveryError = deliveryError;

  const outbox = readJsonMap(EMAIL_OUTBOX_STORAGE_KEY, []);
  const nextOutbox = [outboxEntry, ...(Array.isArray(outbox) ? outbox : [])].slice(0, 40);
  writeJsonValue(EMAIL_OUTBOX_STORAGE_KEY, nextOutbox);

  return { ok: true, outboxEntry, webhookDelivered, smtpDelivered, deliveryError };
}

export async function sendLoginConfirmationEmail({
  account,
  webhookUrl = '',
}) {
  const email = account?.email || '';
  if (!email) return { ok: false, error: 'Missing account email.' };
  const name = account?.profile?.name || 'Traveler';
  const role = account?.profile?.role || USER_ROLE;
  return dispatchWebsiteEmail({
    to: email,
    accountEmail: email,
    recipientName: name,
    subject: `RoamRoots Login Confirmation (${role})`,
    body: `Hello ${name}, a verified ${role} login to your RoamRoots account (${email}) succeeded at ${new Date().toLocaleString()}.`,
    eventType: 'LOGIN_CONFIRMATION',
    webhookUrl,
  });
}

export async function sendTripItineraryEmail({
  toEmail,
  recipientName = '',
  trip,
  bodyText = '',
  webhookUrl = '',
}) {
  const normEmail = normalizeLoginEmail(toEmail);
  if (!normEmail) {
    return { ok: false, error: 'Recipient email address is required.' };
  }
  const tripTitle = trip?.title || 'Trip Itinerary';
  const res = await dispatchWebsiteEmail({
    to: normEmail,
    accountEmail: normEmail,
    recipientName: recipientName || normEmail,
    subject: `RoamRoot Trip Itinerary: ${tripTitle}`,
    body: bodyText || `Trip plan "${tripTitle}" sent from ${OFFICIAL_SENDER_EMAIL}.`,
    eventType: 'TRIP_ITINERARY_EMAIL',
    webhookUrl,
  });
  appendSecurityAudit({
    type: 'TRIP_EMAIL_SENT',
    email: normEmail,
    detail: `Trip itinerary "${tripTitle}" dispatched from ${OFFICIAL_SENDER_EMAIL} to ${normEmail}.`,
  });
  return res;
}

function findAccountForLogin({ identifier, expectedRole = null }) {
  const raw = (identifier || '').trim();
  const norm = normalizeLoginEmail(raw);
  if (!raw) {
    return { ok: false, error: 'Please enter your login Email ID (or Host Phone Number).' };
  }

  const accounts = loadAccounts();
  const hostEmail = getHostEmail();
  const looksLikeEmail = raw.includes('@') || norm === DEFAULT_HOST_OWNER_EMAIL;

  if (expectedRole === 'user') {
    if (!raw.includes('@') || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(norm)) {
      return {
        ok: false,
        error: 'Users can only log in with their registered Email ID (phone login is Host-only).',
      };
    }
    if (isHostEmail(norm)) {
      return {
        ok: false,
        error: `${hostEmail} is the sole Host & Owner. Please switch to Host Login.`,
      };
    }
    const userAcc = accounts[norm];
    if (!userAcc) {
      return {
        ok: false,
        error: 'No User profile found for this email ID. Please create your User profile first.',
      };
    }
    return { ok: true, account: userAcc, usedPhone: false };
  }

  if (expectedRole === 'host') {
    const hostAcc = accounts[hostEmail];
    if (looksLikeEmail) {
      if (!isHostEmail(norm)) {
        return {
          ok: false,
          error: `Host Login is restricted solely to ${hostEmail} or your saved Host phone number.`,
        };
      }
      if (!hostAcc) {
        return {
          ok: false,
          error: `Host profile (${hostEmail}) could not be located.`,
        };
      }
      return { ok: true, account: hostAcc, usedPhone: false };
    }

    // Host Phone Number Login
    if (!hostAcc) {
      return {
        ok: false,
        error: `Activate your Host profile first using ${hostEmail} before logging in by phone.`,
      };
    }
    if (!hostAcc.profile?.phone || normalizePhoneDigits(hostAcc.profile.phone).length < 7) {
      return {
        ok: false,
        error: `No phone number is saved on your Host profile yet. Log in with ${hostEmail} and save your phone number first.`,
      };
    }
    if (!phonesMatch(raw, hostAcc.profile.phone)) {
      return {
        ok: false,
        error: 'Phone number does not match the saved Host phone number.',
      };
    }
    return { ok: true, account: hostAcc, usedPhone: true };
  }

  // Fallback expectedRole === null: email for anyone, or phone only for Host
  if (looksLikeEmail) {
    const acc = accounts[norm];
    if (!acc) {
      return { ok: false, error: 'No account found for this Email ID.' };
    }
    return { ok: true, account: acc, usedPhone: false };
  }
  const hostAcc = accounts[hostEmail];
  if (hostAcc && phonesMatch(raw, hostAcc.profile?.phone)) {
    return { ok: true, account: hostAcc, usedPhone: true };
  }
  return {
    ok: false,
    error: 'Only the Host can log in by phone number. Users must log in with their Email ID.',
  };
}

/**
 * Direct password change: verifies current password and updates the hashed password.
 */
export async function changePasswordDirect({
  email,
  currentPassword,
  newPassword,
  confirmPassword,
}) {
  const normEmail = (email || '').trim().toLowerCase();
  const accounts = loadAccounts();
  const existing = accounts[normEmail];
  if (!existing) {
    return { ok: false, error: 'Account not found.' };
  }

  const currHash = await hashPassword(currentPassword || '');
  if (currHash !== existing.passwordHash) {
    appendSecurityAudit({
      type: 'PASSWORD_CHANGE_REJECTED',
      email: normEmail,
      role: existing.profile?.role,
      detail: 'Current password mismatch when updating password.',
    });
    return { ok: false, error: 'Current password is incorrect.' };
  }

  if (!newPassword || newPassword.length < 4) {
    return { ok: false, error: 'New password must be at least 4 characters long.' };
  }
  if (confirmPassword !== undefined && newPassword !== confirmPassword) {
    return { ok: false, error: 'New password and Confirm password do not match.' };
  }

  const nextHash = await hashPassword(newPassword);
  const nowIso = new Date().toISOString();
  const updated = updateAccountData(normEmail, (acc) => ({
    ...acc,
    passwordHash: nextHash,
    profile: {
      ...(acc.profile || {}),
      passwordUpdatedAt: nowIso,
      updatedAt: nowIso,
    },
  }));

  if (!updated) {
    return { ok: false, error: 'Could not update password for this profile.' };
  }

  appendSecurityAudit({
    type: 'PASSWORD_CHANGED',
    email: normEmail,
    role: updated.profile.role,
    detail: 'Password updated from profile security settings.',
  });

  return { ok: true, account: updated };
}

/**
 * Host-Only Master Vault: returns sanitized snapshots of ALL profiles, trips,
 * settings, community opinions, email dispatches, and security audit logs strictly
 * when requested by HOST_OWNER_EMAIL.
 */
export function getHostMasterVaultData(requesterEmail) {
  const hostEmail = getHostEmail();
  if (!isHostEmail(requesterEmail)) {
    return {
      ok: false,
      error: `Unauthorized: All-data vault access is restricted strictly to ${hostEmail}.`,
    };
  }

  const accounts = loadAccounts();
  const accountList = Object.values(accounts).map((acc) => {
    const trips = Array.isArray(acc.data?.trips) ? acc.data.trips : [];
    const opinions = Array.isArray(acc.data?.opinions) ? acc.data.opinions : [];
    const settings = acc.data?.settings || DEFAULT_USER_SETTINGS;
    return {
      email: acc.email,
      isHost: isHostEmail(acc.email),
      profile: { ...acc.profile },
      trips,
      opinions,
      settings,
      currencyCode: acc.data?.currencyCode || 'USD',
    };
  });

  // Sort Host first, then newest updated Users
  accountList.sort((a, b) => {
    if (a.isHost !== b.isHost) return a.isHost ? -1 : 1;
    return (b.profile?.updatedAt || '').localeCompare(a.profile?.updatedAt || '');
  });

  return {
    ok: true,
    generatedAt: new Date().toISOString(),
    officialWebsiteEmail: OFFICIAL_SENDER_EMAIL,
    hostEmail: getHostEmail(),
    accounts: accountList,
    totalProfiles: accountList.length,
    totalUsers: accountList.filter((a) => !a.isHost).length,
    totalTrips: accountList.reduce((sum, a) => sum + a.trips.length, 0),
    emailOutbox: getEmailOutbox(),
    securityAudit: getSecurityAuditLog(),
  };
}
