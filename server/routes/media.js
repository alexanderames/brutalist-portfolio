import { Router } from 'express';
import path from 'path';
import { createReadStream, existsSync } from 'fs';
import { readFile, writeFile, mkdir, rename } from 'fs/promises';
import { Readable } from 'stream';
import { pipeline } from 'stream/promises';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { randomUUID } from 'crypto';
import multer from 'multer';
import { signMediaToken, verifyMediaToken } from '../lib/jwt.js';
import { requireAppOrigin, requireSession } from '../middleware/auth.js';
import { watermarkImage } from '../lib/watermark.js';
import * as gcs from '../lib/gcs.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

const mediaRoot = process.env.MEDIA_ROOT || path.join(process.cwd(), 'public');
const allowedOrigin = process.env.ALLOWED_ORIGIN || 'http://localhost:5173';
const UPLOADS_DIR = path.join(mediaRoot, 'uploads');
const METADATA_PATH = path.join(UPLOADS_DIR, 'metadata.json');

const SECTIONS = ['stilllife', 'videos', 'music'];

const router = Router();

const uploadsTempDir = path.join(UPLOADS_DIR, '_tmp');
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    mkdir(uploadsTempDir, { recursive: true }).then(() => cb(null, uploadsTempDir)).catch(cb);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || (file.mimetype === 'image/jpeg' ? '.jpg' : file.mimetype === 'video/mp4' ? '.mp4' : '.bin');
    cb(null, `${randomUUID()}${ext}`);
  },
});
const uploadMw = multer({ storage, limits: { fileSize: 500 * 1024 * 1024 } });

async function ensureUploadsDir() {
  await mkdir(UPLOADS_DIR, { recursive: true });
  for (const s of SECTIONS) await mkdir(path.join(UPLOADS_DIR, s), { recursive: true });
}

const emptyMeta = () => ({ stilllife: [], videos: [], music: [] });

async function loadMetadata() {
  if (gcs.isGcsConfigured()) {
    try {
      const data = await gcs.getMetadata();
      if (!data) return emptyMeta();
      return {
        stilllife: Array.isArray(data.stilllife) ? data.stilllife : [],
        videos: Array.isArray(data.videos) ? data.videos : [],
        music: Array.isArray(data.music) ? data.music : [],
      };
    } catch (err) {
      console.error('GCS loadMetadata:', err);
      return emptyMeta();
    }
  }
  try {
    const raw = await readFile(METADATA_PATH, 'utf8');
    const data = JSON.parse(raw);
    return {
      stilllife: Array.isArray(data.stilllife) ? data.stilllife : [],
      videos: Array.isArray(data.videos) ? data.videos : [],
      music: Array.isArray(data.music) ? data.music : [],
    };
  } catch {
    return emptyMeta();
  }
}

async function saveMetadata(meta) {
  if (gcs.isGcsConfigured()) {
    await gcs.setMetadata(meta);
    return;
  }
  await ensureUploadsDir();
  await writeFile(METADATA_PATH, JSON.stringify(meta, null, 2), 'utf8');
}

function safePath(id) {
  if (!id || typeof id !== 'string') return null;
  const normalized = path.normalize(id).replace(/^(\.\.(\/|\\|$))+/, '');
  return normalized.includes('..') ? null : normalized;
}

router.get('/list', requireAppOrigin, requireSession, async (req, res) => {
  const section = req.query.section;
  if (!SECTIONS.includes(section)) {
    return res.status(400).json({ error: 'Invalid section. Use stilllife, videos, or music.' });
  }
  try {
    const meta = await loadMetadata();
    res.json(meta[section] || []);
  } catch (err) {
    console.error('List error:', err);
    res.status(500).json({ error: 'Failed to list media' });
  }
});

router.post('/upload', requireAppOrigin, requireSession, uploadMw.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const section = (req.body?.section || '').trim();
  const title = (req.body?.title || req.file.originalname || 'Untitled').trim() || 'Untitled';
  const artist = (req.body?.artist || '').trim() || undefined;
  const site = (req.body?.site || '').trim() || undefined;

  if (!SECTIONS.includes(section)) {
    return res.status(400).json({ error: 'Invalid section. Use stilllife, videos, or music.' });
  }

  const relativePath = path.join('uploads', section, req.file.filename).split(path.sep).join('/');
  const item = { id: relativePath, title, artist, site };

  if (gcs.isGcsConfigured()) {
    try {
      const { createReadStream } = await import('fs');
      const stream = createReadStream(req.file.path);
      const ext = path.extname(req.file.filename).toLowerCase();
      const mime = {
        '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif', '.webp': 'image/webp',
        '.mp4': 'video/mp4', '.webm': 'video/webm', '.ogg': 'video/ogg',
        '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg',
      }[ext] || 'application/octet-stream';
      await gcs.uploadFile(relativePath, stream, mime);
      const meta = await loadMetadata();
      meta[section] = meta[section] || [];
      meta[section].unshift(item);
      await saveMetadata(meta);
      const { unlink } = await import('fs/promises');
      await unlink(req.file.path).catch(() => {});
      return res.json(item);
    } catch (err) {
      console.error('GCS upload error:', err);
      return res.status(500).json({ error: 'Failed to upload to storage' });
    }
  }

  const sectionDir = path.join(UPLOADS_DIR, section);
  const finalPath = path.join(sectionDir, req.file.filename);
  const tempPath = req.file.path;
  try {
    await mkdir(sectionDir, { recursive: true });
    await rename(tempPath, finalPath);
  } catch (err) {
    console.error('Upload move error:', err);
    return res.status(500).json({ error: 'Failed to save file' });
  }
  try {
    const meta = await loadMetadata();
    meta[section] = meta[section] || [];
    meta[section].unshift(item);
    await saveMetadata(meta);
    res.json(item);
  } catch (err) {
    console.error('Upload metadata error:', err);
    res.status(500).json({ error: 'Failed to save metadata' });
  }
});

router.get('/url', requireAppOrigin, requireSession, (req, res) => {
  const type = req.query.type; // image | video | audio
  const id = req.query.id;     // local path relative to mediaRoot
  const url = req.query.url;  // external URL to proxy (encodeURIComponent)
  const watermark = req.query.watermark === '1' && type === 'image';

  if (!type || (!id && !url)) {
    return res.status(400).json({ error: 'Missing type and (id or url)' });
  }

  let payload;
  if (url) {
    try {
      const decoded = decodeURIComponent(url);
      if (!decoded.startsWith('http://') && !decoded.startsWith('https://')) {
        return res.status(400).json({ error: 'Invalid url' });
      }
      payload = { type, extUrl: decoded };
    } catch {
      return res.status(400).json({ error: 'Invalid url' });
    }
  } else {
    const safe = safePath(id);
    if (!safe) return res.status(400).json({ error: 'Invalid id' });
    payload = { type, id: safe };
  }
  if (watermark) payload.watermark = true;

  const token = signMediaToken(payload);
  const streamPath = `/api/media/stream?token=${token}`;
  res.json({ url: streamPath });
});

router.get('/stream', requireAppOrigin, async (req, res) => {
  const token = req.query.token;
  if (!token) return res.status(401).json({ error: 'Missing token' });

  let payload;
  try {
    payload = verifyMediaToken(token);
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }

  const referer = req.get('Referer') || req.get('Referrer');
  const allowed = allowedOrigin.split(',').map((o) => o.trim());
  const ok = allowed.some((o) => referer && referer.startsWith(o));
  if (!ok) return res.status(403).json({ error: 'Forbidden: referer required' });

  const { type, id, extUrl, watermark } = payload;

  if (extUrl) {
    return proxyExternal(req, res, extUrl);
  }

  if (gcs.isGcsConfigured()) {
    const stream = await gcs.downloadStream(id);
    if (!stream) return res.status(404).json({ error: 'Not found' });
    if (type === 'image' && watermark) {
      const buf = await gcs.downloadBuffer(id);
      if (!buf) return res.status(404).json({ error: 'Not found' });
      const out = await watermarkImage(buf);
      res.setHeader('Content-Type', 'image/jpeg');
      res.setHeader('Cache-Control', 'private, no-store');
      return res.send(out);
    }
    const ext = path.extname(id).toLowerCase();
    const mime = {
      '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif', '.webp': 'image/webp',
      '.mp4': 'video/mp4', '.webm': 'video/webm', '.ogg': 'video/ogg',
      '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.webm': 'audio/webm',
    }[ext] || 'application/octet-stream';
    res.setHeader('Content-Type', mime);
    res.setHeader('Cache-Control', 'private, no-store');
    return pipeline(stream, res);
  }

  const localPath = path.join(mediaRoot, id);
  if (!existsSync(localPath)) return res.status(404).json({ error: 'Not found' });

  if (type === 'image' && watermark) {
    return streamWatermarked(req, res, localPath);
  }

  const ext = path.extname(id).toLowerCase();
  const mime = {
    '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif', '.webp': 'image/webp',
    '.mp4': 'video/mp4', '.webm': 'video/webm', '.ogg': 'video/ogg',
    '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.webm': 'audio/webm',
  }[ext] || 'application/octet-stream';

  res.setHeader('Content-Type', mime);
  res.setHeader('Cache-Control', 'private, no-store');
  await pipeline(createReadStream(localPath), res);
});

async function streamWatermarked(req, res, localPath) {
  try {
    const { readFile } = await import('fs/promises');
    const buffer = await readFile(localPath);
    const out = await watermarkImage(buffer);
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'private, no-store');
    res.send(out);
  } catch (err) {
    console.error('Watermark error:', err);
    res.status(500).json({ error: 'Failed to serve image' });
  }
}

async function proxyExternal(req, res, extUrl) {
  try {
    const resp = await fetch(extUrl, { headers: { Accept: req.get('Accept') || '*/*' } });
    if (!resp.ok) return res.status(resp.status).json({ error: 'Upstream error' });
    const contentType = resp.headers.get('Content-Type') || 'application/octet-stream';
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'private, no-store');
    const nodeStream = Readable.fromWeb(resp.body);
    await pipeline(nodeStream, res);
  } catch (err) {
    console.error('Proxy error:', err);
    res.status(502).json({ error: 'Failed to fetch media' });
  }
}

export default router;
