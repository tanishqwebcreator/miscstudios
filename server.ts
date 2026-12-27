import express from 'express';
import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MESSAGE_MIN = 10;
const RATE_LIMIT_MS = 10_000;
const lastSubmitByIp = new Map<string, number>();

interface ContactPayload {
  first_name?: string;
  last_name?: string;
  name?: string;
  company?: string;
  email?: string;
  message?: string;
  services?: string;
  project_size?: string;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '32kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/googlefd4499c45537e52e.html', (_req, res) => {
    res.type('text/html').send('google-site-verification: googlefd4499c45537e52e.html');
  });

  app.post('/api/contact', async (req, res) => {
    const ip =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0]?.trim()
        : req.ip) || 'local';

    const now = Date.now();
    const last = lastSubmitByIp.get(ip) || 0;
    if (now - last < RATE_LIMIT_MS) {
      res.status(429).json({
        ok: false,
        error: 'Your message was just sent. Please wait a few seconds before sending another.',
      });
      return;
    }

    const body = (req.body || {}) as ContactPayload;
    const first_name = String(body.first_name || '').trim();
    const last_name = String(body.last_name || '').trim();
    const email = String(body.email || '').trim();
    const company = String(body.company || '-').trim() || '-';
    const message = String(body.message || '').trim();
    const services = String(body.services || 'Not specified').trim() || 'Not specified';
    const project_size = String(body.project_size || 'Not specified').trim() || 'Not specified';

    if (!first_name) {
      res.status(400).json({ ok: false, error: 'Please enter your first name.' });
      return;
    }
    if (!email || !EMAIL_RE.test(email)) {
      res.status(400).json({
        ok: false,
        error: 'That email does not look right. Check for a missing @ or a typo.',
      });
      return;
    }
    if (!message || message.length < MESSAGE_MIN) {
      res.status(400).json({
        ok: false,
        error: `A little more detail helps. Write at least ${MESSAGE_MIN} characters.`,
      });
      return;
    }

    const serviceId = process.env.EMAILJS_SERVICE_ID?.trim();
    const templateId = process.env.EMAILJS_TEMPLATE_ID?.trim();
    const publicKey = process.env.EMAILJS_PUBLIC_KEY?.trim();
    const privateKey = process.env.EMAILJS_PRIVATE_KEY?.trim();

    if (!serviceId || !templateId || !publicKey) {
      lastSubmitByIp.set(ip, now);
      res.status(200).json({
        ok: true,
        mode: 'demo',
        message: 'Validated in demo mode (EmailJS environment credentials are not configured).',
      });
      return;
    }

    try {
      const emailJsResponse = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: serviceId,
          template_id: templateId,
          user_id: publicKey,
          ...(privateKey ? { accessToken: privateKey } : {}),
          template_params: {
            first_name,
            last_name,
            name: [first_name, last_name].filter(Boolean).join(' '),
            company,
            email,
            message,
            services,
            project_size,
          },
        }),
      });

      if (!emailJsResponse.ok) {
        const text = await emailJsResponse.text().catch(() => '');
        console.error('EmailJS upstream error:', emailJsResponse.status, text);
        res.status(502).json({
          ok: false,
          error: 'Something went wrong sending your message. Please try again in a moment.',
        });
        return;
      }

      lastSubmitByIp.set(ip, now);
      res.status(200).json({ ok: true, mode: 'live' });
    } catch (err) {
      console.error('Contact send failed:', err);
      res.status(500).json({
        ok: false,
        error: 'Something went wrong sending your message. Please try again in a moment.',
      });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MISC STUDIO server running on http://localhost:${PORT}`);
  });
}

startServer();
