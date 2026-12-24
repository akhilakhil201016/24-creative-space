import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';
import { DEFAULT_PORTFOLIO_DATA } from './src/data/defaultPortfolio.ts';
import {
  validateContactForm,
  buildWhatsAppUrl,
  buildMailtoHref,
  buildGmailComposeUrl,
} from './src/utils/contactLogic.ts';
import { isValidMediaUrl } from './src/utils/portfolioLogic.ts';
import type { ContactSubmissionPayload, PortfolioData } from './src/types/portfolio.ts';

const PORT = 3000;
const ROOT_DIR = process.cwd();
const DATA_DIR = path.resolve(ROOT_DIR, 'data');
const UPLOADS_DIR = path.resolve(ROOT_DIR, 'uploads');
const PORTFOLIO_FILE = path.resolve(DATA_DIR, 'portfolio.json');
const INQUIRIES_FILE = path.resolve(DATA_DIR, 'inquiries.json');

const ALLOWED_UPLOAD_EXTENSIONS = new Set([
  '.mp4',
  '.webm',
  '.mov',
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
]);

function ensureDirectories() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

function readPortfolioData(): PortfolioData {
  ensureDirectories();
  if (!fs.existsSync(PORTFOLIO_FILE)) {
    fs.writeFileSync(PORTFOLIO_FILE, JSON.stringify(DEFAULT_PORTFOLIO_DATA, null, 2), 'utf8');
    return DEFAULT_PORTFOLIO_DATA;
  }
  try {
    const raw = fs.readFileSync(PORTFOLIO_FILE, 'utf8');
    const parsed = JSON.parse(raw) as PortfolioData;
    return {
      ...DEFAULT_PORTFOLIO_DATA,
      ...parsed,
      profile: { ...DEFAULT_PORTFOLIO_DATA.profile, ...(parsed.profile ?? {}) },
      contact: { ...DEFAULT_PORTFOLIO_DATA.contact, ...(parsed.contact ?? {}) },
    };
  } catch {
    return DEFAULT_PORTFOLIO_DATA;
  }
}

function writePortfolioData(data: PortfolioData): void {
  ensureDirectories();
  fs.writeFileSync(PORTFOLIO_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function sanitizePortfolioUrls(data: PortfolioData): boolean {
  const urlsToCheck: string[] = [
    data.profile?.directorPortraitUrl ?? '',
    data.profile?.showreelVideoUrl ?? '',
    data.profile?.showreelPosterUrl ?? '',
    data.contact?.instagramUrl ?? '',
    data.contact?.youtubeUrl ?? '',
    data.contact?.facebookUrl ?? '',
    ...(data.videos ?? []).flatMap((v) => [v.thumbnailUrl ?? '', v.videoUrl ?? '']),
    ...(data.designs ?? []).map((d) => d.imageUrl ?? ''),
  ];
  return urlsToCheck.every((url) => isValidMediaUrl(url));
}

async function startServer() {
  ensureDirectories();
  const app = express();

  app.use(express.json({ limit: '35mb' }));
  app.use('/uploads', express.static(UPLOADS_DIR));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: '24-creative-space' });
  });

  app.get('/api/portfolio', (_req, res) => {
    const portfolio = readPortfolioData();
    res.json(portfolio);
  });

  app.put('/api/portfolio', (req, res) => {
    const payload = req.body as PortfolioData;
    if (!payload || typeof payload !== 'object' || !Array.isArray(payload.videos) || !Array.isArray(payload.designs)) {
      res.status(400).json({ error: 'Invalid portfolio payload.' });
      return;
    }
    if (!sanitizePortfolioUrls(payload)) {
      res.status(400).json({ error: 'Invalid media or link URL detected.' });
      return;
    }
    writePortfolioData(payload);
    res.json({ ok: true, portfolio: payload });
  });

  app.post('/api/upload', (req, res) => {
    const { filename, base64Data } = req.body as { filename?: string; base64Data?: string };
    if (!filename || typeof filename !== 'string' || !base64Data || typeof base64Data !== 'string') {
      res.status(400).json({ error: 'Filename and file content are required.' });
      return;
    }

    const ext = path.extname(filename).toLowerCase();
    if (!ALLOWED_UPLOAD_EXTENSIONS.has(ext)) {
      res.status(400).json({
        error: 'Unsupported file format. Upload MP4, WebM, MOV, JPG, PNG, or WebP.',
      });
      return;
    }

    const cleanBase = path
      .basename(filename, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '-')
      .slice(0, 48) || 'media';
    const uniqueName = `${cleanBase}-${Date.now()}-${crypto.randomBytes(3).toString('hex')}${ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, uniqueName);

    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }

    try {
      const commaIndex = base64Data.indexOf(',');
      const rawBase64 = commaIndex >= 0 ? base64Data.slice(commaIndex + 1) : base64Data;
      const buffer = Buffer.from(rawBase64, 'base64');
      if (buffer.length === 0 || buffer.length > 25 * 1024 * 1024) {
        res.status(400).json({ error: 'File must be between 1 byte and 25 MB.' });
        return;
      }
      fs.writeFileSync(targetPath, buffer);
      res.status(201).json({ url: `/uploads/${uniqueName}` });
    } catch {
      res.status(500).json({ error: 'Failed to store uploaded file.' });
    }
  });

  app.post('/api/contact', (req, res) => {
    const body = req.body && typeof req.body === 'object' ? (req.body as Partial<ContactSubmissionPayload>) : {};
    const payload: ContactSubmissionPayload = {
      fullName: typeof body.fullName === 'string' ? body.fullName.slice(0, 120) : '',
      email: typeof body.email === 'string' ? body.email.slice(0, 160) : '',
      category: typeof body.category === 'string' ? body.category.slice(0, 240) : '',
      budget: typeof body.budget === 'string' ? body.budget.slice(0, 120) : '',
      description: typeof body.description === 'string' ? body.description.slice(0, 2000) : '',
    };

    const validation = validateContactForm(payload);

    if (!validation.valid) {
      res.status(400).json({ error: 'Validation failed.', errors: validation.errors });
      return;
    }

    const portfolio = readPortfolioData();
    const record = {
      id: `inq-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      fullName: payload.fullName.trim(),
      email: payload.email.trim(),
      category: payload.category.trim(),
      budget: (payload.budget ?? '').trim(),
      description: payload.description.trim(),
      receivedAt: new Date().toISOString(),
    };

    try {
      let existing: unknown[] = [];
      if (fs.existsSync(INQUIRIES_FILE)) {
        const raw = fs.readFileSync(INQUIRIES_FILE, 'utf8');
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) existing = parsed;
      }
      existing.unshift(record);
      fs.writeFileSync(INQUIRIES_FILE, JSON.stringify(existing, null, 2), 'utf8');

      const whatsappRedirectUrl = buildWhatsAppUrl(portfolio.contact.whatsappNumber, record);
      const mailtoRedirectUrl = buildMailtoHref(portfolio.contact, undefined, record);
      const gmailComposeUrl = buildGmailComposeUrl(portfolio.contact, record);

      res.status(201).json({
        id: record.id,
        receivedAt: record.receivedAt,
        whatsappRedirectUrl,
        mailtoRedirectUrl,
        gmailComposeUrl,
        summary: {
          fullName: record.fullName,
          email: record.email,
          category: record.category,
          budget: record.budget,
          description: record.description,
        },
        message: `Your brief is saved and ready. Tap Send on WhatsApp to send all details to ${portfolio.contact.whatsappDisplay}, or send directly to ${portfolio.contact.email} via Gmail.`,
      });
    } catch {
      res.status(500).json({ error: 'Unable to record inquiry on server.' });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`24 Creative Space server listening on http://localhost:${PORT}`);
  });
}

startServer();
