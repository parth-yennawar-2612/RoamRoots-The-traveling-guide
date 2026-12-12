import fs from 'node:fs';
import path from 'node:path';
import nodemailer from 'nodemailer';

function parseEnvFileIntoMap(filePath) {
  const out = {};
  try {
    if (!fs.existsSync(filePath)) return out;
    const raw = fs.readFileSync(filePath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      out[key] = val;
    }
  } catch {
    // Ignore unreadable env files
  }
  return out;
}

/**
 * Hydrates process.env.GMAIL_USER / GMAIL_APP_PASSWORD from .env / .env.local
 * (never exposed to browser JS because variables have no VITE_ prefix).
 */
export function loadSmtpConfig(rootDir = process.cwd()) {
  const envBase = parseEnvFileIntoMap(path.join(rootDir, '.env'));
  const envLocal = parseEnvFileIntoMap(path.join(rootDir, '.env.local'));
  const mergedFiles = { ...envBase, ...envLocal };

  for (const key of ['GMAIL_USER', 'GMAIL_APP_PASSWORD', 'SMTP_FROM_NAME', 'SMTP_EMAIL', 'SMTP_PASS']) {
    if (!process.env[key] && mergedFiles[key]) {
      process.env[key] = mergedFiles[key];
    }
  }

  const email = (
    process.env.GMAIL_USER ||
    mergedFiles.GMAIL_USER ||
    process.env.SMTP_EMAIL ||
    mergedFiles.SMTP_EMAIL ||
    ''
  )
    .trim()
    .toLowerCase();

  const rawPass = (
    process.env.GMAIL_APP_PASSWORD ||
    mergedFiles.GMAIL_APP_PASSWORD ||
    process.env.SMTP_PASS ||
    mergedFiles.SMTP_PASS ||
    ''
  ).trim();

  // Google shows 16-char App Passwords spaced as "xxxx xxxx xxxx xxxx" — normalize only exact 16-char spaced app passwords
  const compact = rawPass.replace(/\s+/g, '');
  const pass = /^[a-z0-9]{16}$/i.test(compact) && rawPass.includes(' ') ? compact : rawPass;

  const fromName = (
    process.env.SMTP_FROM_NAME ||
    mergedFiles.SMTP_FROM_NAME ||
    'RoamRoot Official'
  ).trim();

  return {
    service: 'gmail',
    host: 'smtp.gmail.com',
    port: 465,
    email,
    pass,
    fromName,
    configured: Boolean(email && pass),
  };
}

export function saveSmtpConfigToEnvLocal(
  { email = 'roamroots.official@gmail.com', pass = '', fromName = 'RoamRoot Official' },
  rootDir = process.cwd(),
) {
  const cleanEmail = String(email || 'roamroots.official@gmail.com').trim().toLowerCase();
  const rawPass = String(pass || '').trim();
  const compact = rawPass.replace(/\s+/g, '');
  const cleanPass = /^[a-z0-9]{16}$/i.test(compact) ? compact : rawPass;
  const cleanFromName = String(fromName || 'RoamRoot Official').trim();

  const lines = [
    '# Server-only Gmail SMTP credentials for Nodemailer (never exposed to browser JS)',
    `GMAIL_USER=${cleanEmail}`,
    `GMAIL_APP_PASSWORD=${cleanPass}`,
    `SMTP_FROM_NAME=${cleanFromName}`,
    '',
  ];
  fs.writeFileSync(path.join(rootDir, '.env'), lines.join('\n'), 'utf8');
  fs.writeFileSync(path.join(rootDir, '.env.local'), lines.join('\n'), 'utf8');

  process.env.GMAIL_USER = cleanEmail;
  process.env.GMAIL_APP_PASSWORD = cleanPass;
  process.env.SMTP_FROM_NAME = cleanFromName;

  return loadSmtpConfig(rootDir);
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildBrandedHtmlEmail({
  subject = 'RoamRoot Notification',
  text = '',
  pin = '',
  recipientName = '',
  eventType = 'WEBSITE_EMAIL',
}) {
  const greetingName = escapeHtml(recipientName || 'Traveler');
  const safeSubject = escapeHtml(subject);
  const safeText = escapeHtml(text).replace(/\r?\n/g, '<br />');
  const badge = escapeHtml(String(eventType || 'NOTIFICATION').replace(/_/g, ' '));
  const pinSection = pin
    ? `<div style="margin:20px 0;padding:18px;border-radius:14px;background:#FFF7ED;border:2px dashed #EA580C;text-align:center;">
         <div style="font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#9A3412;">Your 6-Digit Verification Code</div>
         <div style="margin-top:8px;font-family:monospace;font-size:32px;font-weight:800;letter-spacing:0.28em;color:#EA580C;">${escapeHtml(pin)}</div>
         <div style="margin-top:6px;font-size:11px;color:#7C5E52;">Valid for 10 minutes. Never share this PIN with anyone.</div>
       </div>`
    : '';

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
          <div style="display:inline-block;padding:4px 10px;border-radius:999px;background:#FEF3C7;color:#92400E;font-size:10px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;">${badge}</div>
          <p style="margin:14px 0 10px;font-size:14px;line-height:1.6;">Hello <strong>${greetingName}</strong>,</p>
          <p style="margin:0 0 12px;font-size:14px;line-height:1.65;color:#43281C;">${safeText}</p>
          ${pinSection}
          <hr style="border:none;border-top:1px solid #FED7AA;margin:20px 0;" />
          <p style="margin:0;font-size:11px;line-height:1.5;color:#7C5E52;">
            Sent securely via Nodemailer from <strong>RoamRoot Official</strong>.<br />
            Owner: Parth Yennawar · <a href="mailto:roamroots.official@gmail.com" style="color:#EA580C;">roamroots.official@gmail.com</a>
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function createGmailTransporter(email, pass) {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: email,
      pass,
    },
  });
}

function formatNodemailerFailure(err, email) {
  const rawMsg = err?.message || 'Nodemailer Gmail SMTP send failed.';
  const isAuthErr = err?.responseCode === 535 || /535|Username and Password not accepted|Invalid login/i.test(rawMsg);
  return {
    ok: false,
    code: isAuthErr ? 'SMTP_AUTH_FAILED' : 'SMTP_SEND_ERROR',
    error: isAuthErr
      ? `Gmail rejected SMTP login (535) for ${email}. Make sure 2-Step Verification is enabled and GMAIL_APP_PASSWORD in .env is a valid 16-character Google App Password (https://myaccount.google.com/apppasswords).`
      : rawMsg,
    from: email,
  };
}

/**
 * Tests Gmail SMTP login with Nodemailer without sending an email.
 */
export async function verifySmtpConnection({ overrideConfig = null, rootDir = process.cwd() } = {}) {
  const baseCfg = loadSmtpConfig(rootDir);
  const email = (overrideConfig?.email || baseCfg.email || '').trim().toLowerCase();
  const pass = (overrideConfig?.pass ?? baseCfg.pass ?? '').trim();

  if (!email || !pass) {
    return {
      ok: false,
      code: 'SMTP_NOT_CONFIGURED',
      error: 'GMAIL_USER or GMAIL_APP_PASSWORD is missing in .env.',
      from: email || 'roamroots.official@gmail.com',
    };
  }

  try {
    const transporter = createGmailTransporter(email, pass);
    await transporter.verify();
    return {
      ok: true,
      from: email,
      host: 'smtp.gmail.com',
      port: 465,
      message: `Nodemailer verified Gmail SMTP cleanly for ${email}.`,
    };
  } catch (err) {
    return formatNodemailerFailure(err, email);
  }
}

/**
 * Sends a RoamRoots-branded HTML + plain-text email using Nodemailer (service: 'gmail').
 */
export async function sendEmailViaSmtp({
  to,
  subject,
  text,
  html = '',
  pin = '',
  recipientName = '',
  eventType = 'WEBSITE_EMAIL',
  rootDir = process.cwd(),
}) {
  const cfg = loadSmtpConfig(rootDir);
  if (!cfg.configured) {
    return {
      ok: false,
      code: 'SMTP_NOT_CONFIGURED',
      error: 'GMAIL_USER or GMAIL_APP_PASSWORD is not configured in .env.',
      from: cfg.email || 'roamroots.official@gmail.com',
    };
  }

  const cleanTo = String(to || '').trim();
  if (!cleanTo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanTo)) {
    return {
      ok: false,
      code: 'INVALID_RECIPIENT',
      error: `Invalid recipient email address: "${cleanTo}".`,
      from: cfg.email,
    };
  }

  const finalSubject = String(subject || 'RoamRoot Notification').replace(/[\r\n]+/g, ' ');
  const finalText = String(text || 'Notification from RoamRoot.');
  const finalHtml =
    html && html.trim()
      ? html
      : buildBrandedHtmlEmail({
          subject: finalSubject,
          text: finalText,
          pin,
          recipientName,
          eventType,
        });

  try {
    const transporter = createGmailTransporter(cfg.email, cfg.pass);
    const info = await transporter.sendMail({
      from: `"${cfg.fromName}" <${cfg.email}>`,
      to: cleanTo,
      subject: finalSubject,
      text: finalText,
      html: finalHtml,
    });

    return {
      ok: true,
      messageId: info.messageId,
      accepted: info.accepted,
      from: cfg.email,
      to: cleanTo,
    };
  } catch (err) {
    return formatNodemailerFailure(err, cfg.email);
  }
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    if (req.body && typeof req.body === 'object') {
      resolve(req.body);
      return;
    }
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) {
        reject(new Error('Request payload too large.'));
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON payload.'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

/**
 * Shared Connect/Node/Vercel middleware handling:
 * - GET  /api/email-status
 * - POST /api/send-email
 * - POST /api/configure-smtp
 */
export function createMailApiMiddleware(rootDir = process.cwd()) {
  return async (req, res, next) => {
    const url = (req.url || '').split('?')[0];

    if (url === '/api/email-status' && req.method === 'GET') {
      const cfg = loadSmtpConfig(rootDir);
      sendJson(res, 200, {
        ok: true,
        configured: cfg.configured,
        senderEmail: cfg.email,
        senderName: cfg.fromName,
        host: cfg.host,
        port: cfg.port,
        message: cfg.configured
          ? `Nodemailer Gmail SMTP configured (${cfg.email}).`
          : 'GMAIL_USER / GMAIL_APP_PASSWORD not set yet in .env.',
      });
      return;
    }

    if (url === '/api/configure-smtp' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const baseCfg = loadSmtpConfig(rootDir);
        const email = (body.email || baseCfg.email || 'roamroots.official@gmail.com')
          .trim()
          .toLowerCase();
        const pass = String(body.appPassword || body.pass || '').trim();

        if (!pass) {
          sendJson(res, 200, {
            ok: false,
            code: 'MISSING_PASS',
            error: 'Please enter the Gmail App Password before verifying.',
          });
          return;
        }

        const verifyRes = await verifySmtpConnection({
          rootDir,
          overrideConfig: { email, pass },
        });
        if (!verifyRes.ok) {
          sendJson(res, 200, verifyRes);
          return;
        }

        const savedCfg = saveSmtpConfigToEnvLocal(
          { email, pass, fromName: baseCfg.fromName },
          rootDir,
        );

        sendJson(res, 200, {
          ok: true,
          configured: savedCfg.configured,
          senderEmail: savedCfg.email,
          host: savedCfg.host,
          port: savedCfg.port,
          message: `Verified & activated Nodemailer Gmail SMTP for ${savedCfg.email}.`,
        });
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err?.message || 'Could not configure SMTP.' });
      }
      return;
    }

    if (url === '/api/send-email' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const recipient = body.to || body.email || '';
        const subject = body.subject || 'RoamRoot Notification';
        const text =
          body.message ||
          body.text ||
          (body.pin
            ? `Your RoamRoot verification PIN is ${body.pin}.`
            : 'Notification from RoamRoot.');
        const result = await sendEmailViaSmtp({
          to: recipient,
          subject,
          text,
          html: body.html || '',
          pin: body.pin || '',
          recipientName: body.name || body.recipientName || '',
          eventType: body.eventType || 'WEBSITE_EMAIL',
          rootDir,
        });
        sendJson(res, 200, result);
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err?.message || 'Bad request.' });
      }
      return;
    }

    if (typeof next === 'function') {
      next();
    }
  };
}
