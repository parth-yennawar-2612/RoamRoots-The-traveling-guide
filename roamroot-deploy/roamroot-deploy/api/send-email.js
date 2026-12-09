import { loadSmtpConfig, sendEmailViaSmtp } from '../server/smtpMailer.mjs';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  }

  try {
    loadSmtpConfig(process.cwd());
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const recipient = body.to || body.email || '';
    const subject = body.subject || 'RoamRoot Notification';
    const text =
      body.message ||
      body.text ||
      (body.pin ? `Your RoamRoot verification PIN is ${body.pin}.` : 'Notification from RoamRoot.');

    const result = await sendEmailViaSmtp({
      to: recipient,
      subject,
      text,
      html: body.html || '',
      pin: body.pin || '',
      recipientName: body.name || body.recipientName || '',
      eventType: body.eventType || 'WEBSITE_EMAIL',
    });

    return res.status(result.ok ? 200 : result.code === 'INVALID_RECIPIENT' ? 400 : 200).json(result);
  } catch (err) {
    return res.status(500).json({ ok: false, error: err?.message || 'Failed to send email.' });
  }
}
