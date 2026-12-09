import http from 'node:http';
import { createMailApiMiddleware, loadSmtpConfig } from './smtpMailer.mjs';

const port = Number(process.env.MAIL_RELAY_PORT || 5174);
const middleware = createMailApiMiddleware(process.cwd());

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }
  middleware(req, res, () => {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ ok: false, error: 'Not found' }));
  });
});

server.listen(port, () => {
  const cfg = loadSmtpConfig(process.cwd());
  console.log(
    `[RoamRoot Mail Relay] Listening on http://localhost:${port} | Sender: ${cfg.email} | Configured: ${cfg.configured}`,
  );
});
