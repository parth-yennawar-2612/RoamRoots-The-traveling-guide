import { loadSmtpConfig } from '../server/smtpMailer.mjs';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  }

  const cfg = loadSmtpConfig(process.cwd());
  return res.status(200).json({
    ok: true,
    configured: cfg.configured,
    senderEmail: cfg.email,
    senderName: cfg.fromName,
    host: cfg.host,
    port: cfg.port,
    message: cfg.configured
      ? `Nodemailer Gmail SMTP configured (${cfg.email}).`
      : 'GMAIL_USER / GMAIL_APP_PASSWORD not set yet in environment variables.',
  });
}
