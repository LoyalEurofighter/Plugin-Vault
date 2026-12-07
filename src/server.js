import express from 'express';
import multer from 'multer';
import { ZipArchive } from 'archiver';
import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_CATEGORIES,
  computeSha256,
  createStore,
  getExtension,
  sanitizeFilename,
  slugify,
} from './store.js';
import { createUserStore, verifyPassword } from './users.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '../public');

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = process.env.DATA_DIR || path.resolve(__dirname, '../data');
const MAX_FILE_SIZE_MB = Math.max(1, Number(process.env.MAX_FILE_SIZE_MB) || 250);
const UPLOAD_TOKEN = (process.env.UPLOAD_TOKEN || '').trim();
const ADMIN_USERNAME = (process.env.ADMIN_USERNAME || '').trim();
const ADMIN_PASSWORD = (process.env.ADMIN_PASSWORD || '').trim();
const SESSION_COOKIE = 'pv_session';
const SESSION_MAX_AGE_SEC = 30 * 24 * 60 * 60;

const store = createStore(DATA_DIR);
const userStore = createUserStore(DATA_DIR);

if (ADMIN_USERNAME && ADMIN_PASSWORD) {
  await userStore.bootstrapFromEnv(ADMIN_USERNAME, ADMIN_PASSWORD);
}

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', true);
app.use(express.json({ limit: '1mb' }));

function parseCookies(header) {
  const result = {};
  if (!header || typeof header !== 'string') return result;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  }
  return result;
}

function setSessionCookie(req, res, token) {
  const secure = req.secure || req.get('x-forwarded-proto') === 'https';
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${SESSION_MAX_AGE_SEC}`,
  ];
  if (secure) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(res) {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`
  );
}

function verifyTokenValue(candidate) {
  if (!UPLOAD_TOKEN) return false;
  if (typeof candidate !== 'string' || !candidate) return false;
  const a = Buffer.from(candidate);
  const b = Buffer.from(UPLOAD_TOKEN);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

// Attach authenticated user and/or upload token flag to every request
app.use((req, _res, next) => {
  const cookies = parseCookies(req.headers.cookie);
  const sessToken = cookies[SESSION_COOKIE] || '';
  req.sessionToken = sessToken;
  req.user = userStore.getSessionUser(sessToken);

  const headerToken = req.get('x-upload-token') || '';
  const authHeader = req.get('authorization') || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  req.hasUploadToken = verifyTokenValue(headerToken) || verifyTokenValue(bearerToken);
  next();
});

function canUpload(req) {
  if (req.hasUploadToken) return true;
  if (req.user && (req.user.role === 'admin' || req.user.role === 'uploader')) {
    return true;
  }
  return false;
}

function canModifyItem(req, item) {
  if (req.hasUploadToken) return true;
  if (!req.user) return false;
  if (req.user.role === 'admin') return true;
  if (req.user.role === 'uploader' && item.uploadedBy?.id === req.user.id) return true;
  return false;
}

function canModifyProfile(req, profile) {
  if (req.hasUploadToken) return true;
  if (!req.user) return false;
  if (req.user.role === 'admin') return true;
  if (req.user.role === 'uploader' && profile.createdBy?.id === req.user.id) return true;
  return false;
}

function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Sign in required.' });
  }
  return next();
}

function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Sign in required.' });
  }
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin permission required.' });
  }
  return next();
}

function requireUploadAccess(req, res, next) {
  if (canUpload(req)) return next();
  if (!userStore.hasUsers()) {
    return res.status(401).json({ error: 'Create an admin account first to upload files.' });
  }
  if (!req.user) {
    return res.status(401).json({ error: 'Please sign in with an authorized account to upload.' });
  }
  return res.status(403).json({ error: 'Your account does not have upload permission.' });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, store.filesDir),
  filename: (_req, file, cb) => {
    const id = crypto.randomBytes(6).toString('hex');
    const safeOrig = sanitizeFilename(file.originalname);
    const ext = getExtension(safeOrig);
    cb(null, `${id}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE_MB * 1024 * 1024,
    files: 1,
  },
});

function parseTags(raw) {
  if (Array.isArray(raw)) {
    return raw.map((t) => String(t).trim()).filter(Boolean).slice(0, 12);
  }
  if (typeof raw === 'string') {
    return raw
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 12);
  }
  return [];
}

function normalizeCategory(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return 'Plugin';
  return trimmed.slice(0, 32);
}

function serializeItem(item) {
  const encodedFilename = encodeURIComponent(item.originalFilename);
  return {
    ...item,
    downloadPath: `/d/${item.id}/${encodedFilename}`,
  };
}

function serializeProfile(profile) {
  const resolvedItems = [];
  let totalSize = 0;
  for (const itemId of profile.itemIds || []) {
    const item = store.getItem(itemId);
    if (item) {
      totalSize += item.size || 0;
      resolvedItems.push({
        id: item.id,
        name: item.name,
        version: item.version,
        category: item.category,
        originalFilename: item.originalFilename,
        extension: item.extension,
        size: item.size,
        sha256: item.sha256,
        downloadPath: `/d/${item.id}/${encodeURIComponent(item.originalFilename)}`,
      });
    }
  }
  const versionSuffix = profile.version ? `-${slugify(profile.version)}` : '';
  const zipFilename = `${slugify(profile.name)}${versionSuffix}.zip`;
  return {
    ...profile,
    items: resolvedItems,
    itemCount: resolvedItems.length,
    totalSize,
    zipFilename,
    downloadPath: `/p/${profile.id}/${encodeURIComponent(zipFilename)}`,
  };
}

// Health check
app.get('/api/health', (_req, res) => {
  const stats = store.getStats();
  res.json({
    status: 'ok',
    uptime: Math.floor(process.uptime()),
    itemCount: stats.totalItems,
    profileCount: stats.totalProfiles,
  });
});

// Client configuration
app.get('/api/config', (_req, res) => {
  res.json({
    setupRequired: !userStore.hasUsers(),
    tokenAuthEnabled: Boolean(UPLOAD_TOKEN),
    maxFileSizeMb: MAX_FILE_SIZE_MB,
    defaultCategories: DEFAULT_CATEGORIES,
  });
});

// --- Auth & Account Routes ---

app.get('/api/auth/me', (req, res) => {
  res.json({
    setupRequired: !userStore.hasUsers(),
    user: req.user,
  });
});

// One-time initial admin creation
app.post('/api/auth/setup', async (req, res) => {
  if (userStore.hasUsers()) {
    return res.status(409).json({ error: 'Setup has already been completed.' });
  }
  try {
    const user = await userStore.createUser({
      username: req.body?.username,
      displayName: req.body?.displayName || req.body?.username,
      password: req.body?.password,
      role: 'admin',
      active: true,
    });
    const token = await userStore.createSession(user.id);
    setSessionCookie(req, res, token);
    return res.status(201).json({ user });
  } catch (err) {
    return res.status(400).json({ error: err.message || 'Failed to create admin account.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const username = String(req.body?.username || '');
  const password = String(req.body?.password || '');
  const user = await userStore.authenticate(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid username or password, or account is disabled.' });
  }
  const token = await userStore.createSession(user.id);
  setSessionCookie(req, res, token);
  return res.json({ user });
});

app.post('/api/auth/logout', async (req, res) => {
  if (req.sessionToken) {
    await userStore.revokeSession(req.sessionToken);
  }
  clearSessionCookie(res);
  return res.json({ ok: true });
});

// Update own profile (displayName and/or password)
app.patch('/api/auth/me', requireAuth, async (req, res) => {
  try {
    const patch = {};
    if (typeof req.body?.displayName === 'string') {
      patch.displayName = req.body.displayName;
    }
    if (typeof req.body?.newPassword === 'string' && req.body.newPassword.length > 0) {
      const fullUser = userStore.getById(req.user.id);
      const currentPassword = String(req.body?.currentPassword || '');
      if (!verifyPassword(currentPassword, fullUser.passwordHash)) {
        return res.status(400).json({ error: 'Current password is incorrect.' });
      }
      patch.password = req.body.newPassword;
    }
    const updated = await userStore.updateUser(req.user.id, patch);
    return res.json({ user: updated });
  } catch (err) {
    return res.status(400).json({ error: err.message || 'Failed to update account.' });
  }
});

// Admin user management
app.get('/api/users', requireAdmin, (_req, res) => {
  res.json({ users: userStore.listUsers() });
});

app.post('/api/users', requireAdmin, async (req, res) => {
  try {
    const user = await userStore.createUser({
      username: req.body?.username,
      displayName: req.body?.displayName,
      password: req.body?.password,
      role: req.body?.role || 'uploader',
      active: req.body?.active !== false,
    });
    return res.status(201).json({ user });
  } catch (err) {
    return res.status(400).json({ error: err.message || 'Failed to create user.' });
  }
});

app.patch('/api/users/:id', requireAdmin, async (req, res) => {
  try {
    const patch = {};
    if (req.body?.username !== undefined) patch.username = req.body.username;
    if (req.body?.displayName !== undefined) patch.displayName = req.body.displayName;
    if (req.body?.role !== undefined) patch.role = req.body.role;
    if (req.body?.active !== undefined) patch.active = req.body.active;
    if (typeof req.body?.password === 'string' && req.body.password.length > 0) {
      patch.password = req.body.password;
    }

    const updated = await userStore.updateUser(req.params.id, patch);
    if (!updated) return res.status(404).json({ error: 'User not found.' });
    return res.json({ user: updated });
  } catch (err) {
    return res.status(400).json({ error: err.message || 'Failed to update user.' });
  }
});

app.delete('/api/users/:id', requireAdmin, async (req, res) => {
  if (req.params.id === req.user.id) {
    return res.status(400).json({ error: 'You cannot delete your own account.' });
  }
  try {
    const removed = await userStore.deleteUser(req.params.id);
    if (!removed) return res.status(404).json({ error: 'User not found.' });
    return res.json({ deleted: true, id: removed.id });
  } catch (err) {
    return res.status(400).json({ error: err.message || 'Failed to delete user.' });
  }
});

// --- Vault Items Routes ---

app.get('/api/items', (req, res) => {
  const query = String(req.query.q || '').trim().toLowerCase();
  const category = String(req.query.category || '').trim();
  const sort = String(req.query.sort || 'newest').trim();

  let list = store.listItems();

  if (category && category !== 'All') {
    list = list.filter((item) => item.category.toLowerCase() === category.toLowerCase());
  }

  if (query) {
    list = list.filter((item) => {
      const haystack = [
        item.name,
        item.originalFilename,
        item.version,
        item.category,
        item.description,
        item.uploadedBy?.username || '',
        item.uploadedBy?.displayName || '',
        ...(item.tags || []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }

  switch (sort) {
    case 'oldest':
      list.sort((a, b) => new Date(a.uploadedAt) - new Date(b.uploadedAt));
      break;
    case 'name':
      list.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
      break;
    case 'downloads':
      list.sort((a, b) => (b.downloads || 0) - (a.downloads || 0));
      break;
    case 'size':
      list.sort((a, b) => (b.size || 0) - (a.size || 0));
      break;
    case 'newest':
    default:
      list.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
      break;
  }

  const stats = store.getStats();
  res.json({
    items: list.map(serializeItem),
    stats,
  });
});

app.post('/api/items', requireUploadAccess, (req, res) => {
  upload.single('file')(req, res, async (err) => {
    if (err) {
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({
          error: `File exceeds the maximum allowed size of ${MAX_FILE_SIZE_MB} MB.`,
        });
      }
      return res.status(400).json({ error: err.message || 'Upload failed.' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No file provided.' });
    }

    try {
      const originalFilename = sanitizeFilename(req.file.originalname);
      const ext = getExtension(originalFilename);
      const fallbackName = ext
        ? originalFilename.slice(0, -ext.length)
        : originalFilename;

      const name = String(req.body?.name || '').trim().slice(0, 120) || fallbackName;
      const version = String(req.body?.version || '').trim().slice(0, 40);
      const category = normalizeCategory(req.body?.category);
      const description = String(req.body?.description || '').trim().slice(0, 500);
      const tags = parseTags(req.body?.tags);

      const sha256 = await computeSha256(req.file.path);
      const id = crypto.randomBytes(5).toString('hex');
      const now = new Date().toISOString();

      const item = {
        id,
        name,
        version,
        category,
        description,
        tags,
        originalFilename,
        storedFilename: req.file.filename,
        extension: ext || '',
        mimeType: req.file.mimetype || 'application/octet-stream',
        size: req.file.size,
        sha256,
        downloads: 0,
        uploadedBy: req.user
          ? { id: req.user.id, username: req.user.username, displayName: req.user.displayName }
          : null,
        uploadedAt: now,
        updatedAt: now,
      };

      await store.addItem(item);
      return res.status(201).json({ item: serializeItem(item) });
    } catch (e) {
      console.error('Error finalizing upload:', e);
      if (req.file?.path) {
        await fsp.unlink(req.file.path).catch(() => {});
      }
      return res.status(500).json({ error: 'Failed to save uploaded file.' });
    }
  });
});

app.patch('/api/items/:id', async (req, res) => {
  const existing = store.getItem(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Item not found.' });
  }
  if (!canModifyItem(req, existing)) {
    return res.status(403).json({ error: 'You do not have permission to edit this file.' });
  }

  const patch = {};
  if (typeof req.body?.name === 'string') {
    const cleaned = req.body.name.trim().slice(0, 120);
    if (!cleaned) return res.status(400).json({ error: 'Name cannot be empty.' });
    patch.name = cleaned;
  }
  if (typeof req.body?.version === 'string') {
    patch.version = req.body.version.trim().slice(0, 40);
  }
  if (typeof req.body?.category === 'string') {
    patch.category = normalizeCategory(req.body.category);
  }
  if (typeof req.body?.description === 'string') {
    patch.description = req.body.description.trim().slice(0, 500);
  }
  if (req.body?.tags !== undefined) {
    patch.tags = parseTags(req.body.tags);
  }

  const updated = await store.updateItem(req.params.id, patch);
  return res.json({ item: serializeItem(updated) });
});

app.delete('/api/items/:id', async (req, res) => {
  const existing = store.getItem(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Item not found.' });
  }
  if (!canModifyItem(req, existing)) {
    return res.status(403).json({ error: 'You do not have permission to delete this file.' });
  }

  const removed = await store.deleteItem(req.params.id);
  return res.json({ deleted: true, id: removed.id });
});

// Direct file download
async function handleDownload(req, res) {
  const item = store.getItem(req.params.id);
  if (!item) {
    return res.status(404).json({ error: 'File not found.' });
  }

  const filePath = store.getFilePath(item.storedFilename);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Stored file is missing on disk.' });
  }

  await store.incrementDownloads(item.id);

  const safeName = sanitizeFilename(item.originalFilename);
  const encodedName = encodeURIComponent(safeName);

  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${safeName.replace(/"/g, '')}"; filename*=UTF-8''${encodedName}`
  );
  res.setHeader('Content-Length', String(item.size));
  res.setHeader('ETag', `"${item.sha256}"`);
  res.setHeader('X-Content-Type-Options', 'nosniff');

  const stream = fs.createReadStream(filePath);
  stream.on('error', (err) => {
    console.error('Download stream error:', err);
    if (!res.headersSent) {
      res.status(500).end('Error reading file');
    }
  });
  stream.pipe(res);
}

app.get('/d/:id', handleDownload);
app.get('/d/:id/:filename', handleDownload);
app.get('/api/items/:id/download', handleDownload);

// --- Profiles / Modpacks Routes ---

app.get('/api/profiles', (req, res) => {
  const query = String(req.query.q || '').trim().toLowerCase();
  const sort = String(req.query.sort || 'newest').trim();

  let list = store.listProfiles().map(serializeProfile);

  if (query) {
    list = list.filter((p) => {
      const haystack = [
        p.name,
        p.version,
        p.description,
        p.createdBy?.username || '',
        ...(p.tags || []),
        ...p.items.map((i) => i.name),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }

  switch (sort) {
    case 'name':
      list.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
      break;
    case 'downloads':
      list.sort((a, b) => (b.downloads || 0) - (a.downloads || 0));
      break;
    case 'size':
      list.sort((a, b) => (b.totalSize || 0) - (a.totalSize || 0));
      break;
    case 'newest':
    default:
      list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      break;
  }

  res.json({ profiles: list });
});

app.post('/api/profiles', requireUploadAccess, async (req, res) => {
  const name = String(req.body?.name || '').trim().slice(0, 120);
  if (!name) {
    return res.status(400).json({ error: 'Profile name is required.' });
  }
  const version = String(req.body?.version || '').trim().slice(0, 40);
  const description = String(req.body?.description || '').trim().slice(0, 500);
  const tags = parseTags(req.body?.tags);
  const rawItemIds = Array.isArray(req.body?.itemIds) ? req.body.itemIds : [];
  const itemIds = [...new Set(rawItemIds.map(String))].filter((id) => Boolean(store.getItem(id)));

  if (itemIds.length === 0) {
    return res.status(400).json({ error: 'Select at least one plugin or file for this profile.' });
  }

  const now = new Date().toISOString();
  const profile = {
    id: `p_${crypto.randomBytes(5).toString('hex')}`,
    name,
    version,
    description,
    tags,
    itemIds,
    downloads: 0,
    createdBy: req.user
      ? { id: req.user.id, username: req.user.username, displayName: req.user.displayName }
      : null,
    createdAt: now,
    updatedAt: now,
  };

  await store.addProfile(profile);
  return res.status(201).json({ profile: serializeProfile(profile) });
});

app.patch('/api/profiles/:id', async (req, res) => {
  const existing = store.getProfile(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Profile not found.' });
  }
  if (!canModifyProfile(req, existing)) {
    return res.status(403).json({ error: 'You do not have permission to edit this profile.' });
  }

  const patch = {};
  if (typeof req.body?.name === 'string') {
    const cleaned = req.body.name.trim().slice(0, 120);
    if (!cleaned) return res.status(400).json({ error: 'Profile name cannot be empty.' });
    patch.name = cleaned;
  }
  if (typeof req.body?.version === 'string') {
    patch.version = req.body.version.trim().slice(0, 40);
  }
  if (typeof req.body?.description === 'string') {
    patch.description = req.body.description.trim().slice(0, 500);
  }
  if (req.body?.tags !== undefined) {
    patch.tags = parseTags(req.body.tags);
  }
  if (Array.isArray(req.body?.itemIds)) {
    const validIds = [...new Set(req.body.itemIds.map(String))].filter((id) =>
      Boolean(store.getItem(id))
    );
    if (validIds.length === 0) {
      return res.status(400).json({ error: 'Select at least one plugin or file for this profile.' });
    }
    patch.itemIds = validIds;
  }

  const updated = await store.updateProfile(req.params.id, patch);
  return res.json({ profile: serializeProfile(updated) });
});

app.delete('/api/profiles/:id', async (req, res) => {
  const existing = store.getProfile(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Profile not found.' });
  }
  if (!canModifyProfile(req, existing)) {
    return res.status(403).json({ error: 'You do not have permission to delete this profile.' });
  }

  const removed = await store.deleteProfile(req.params.id);
  return res.json({ deleted: true, id: removed.id });
});

// Download Profile / Modpack as a streaming ZIP archive
async function handleProfileDownload(req, res) {
  const profile = store.getProfile(req.params.id);
  if (!profile) {
    return res.status(404).json({ error: 'Profile not found.' });
  }

  const serialized = serializeProfile(profile);
  const existingFiles = [];
  for (const itemSummary of serialized.items) {
    const full = store.getItem(itemSummary.id);
    if (!full) continue;
    const filePath = store.getFilePath(full.storedFilename);
    if (fs.existsSync(filePath)) {
      existingFiles.push({ item: full, filePath });
    }
  }

  if (existingFiles.length === 0) {
    return res.status(404).json({ error: 'This profile has no downloadable files.' });
  }

  await store.incrementProfileDownloads(profile.id);

  const safeZipName = sanitizeFilename(serialized.zipFilename);
  const encodedZipName = encodeURIComponent(safeZipName);

  res.setHeader('Content-Type', 'application/zip');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${safeZipName.replace(/"/g, '')}"; filename*=UTF-8''${encodedZipName}`
  );
  res.setHeader('X-Content-Type-Options', 'nosniff');

  const archive = new ZipArchive({ zlib: { level: 6 } });
  archive.on('error', (err) => {
    console.error('Profile zip error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to generate profile archive.' });
    } else {
      res.end();
    }
  });

  archive.pipe(res);

  // Deduplicate filenames inside the zip
  const usedNames = new Set(['manifest.json']);
  const manifestFiles = [];

  for (const { item, filePath } of existingFiles) {
    let entryName = sanitizeFilename(item.originalFilename);
    if (usedNames.has(entryName.toLowerCase())) {
      const ext = getExtension(entryName);
      const base = ext ? entryName.slice(0, -ext.length) : entryName;
      let counter = 2;
      while (usedNames.has(`${base}-${counter}${ext}`.toLowerCase())) {
        counter += 1;
      }
      entryName = `${base}-${counter}${ext}`;
    }
    usedNames.add(entryName.toLowerCase());
    archive.file(filePath, { name: entryName });

    manifestFiles.push({
      id: item.id,
      name: item.name,
      version: item.version || null,
      category: item.category,
      filename: entryName,
      size: item.size,
      sha256: item.sha256,
    });
  }

  const manifest = {
    name: profile.name,
    version: profile.version || null,
    description: profile.description || '',
    tags: profile.tags || [],
    createdBy: profile.createdBy?.username || null,
    generatedAt: new Date().toISOString(),
    files: manifestFiles,
  };

  archive.append(JSON.stringify(manifest, null, 2), { name: 'manifest.json' });
  await archive.finalize();
}

app.get('/p/:id', handleProfileDownload);
app.get('/p/:id/:filename', handleProfileDownload);
app.get('/api/profiles/:id/download', handleProfileDownload);

// Serve frontend static assets
app.use(express.static(PUBLIC_DIR));

app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/') || req.path.startsWith('/d/') || req.path.startsWith('/p/')) {
    return next();
  }
  return res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Plugin Vault listening on http://0.0.0.0:${PORT}`);
  console.log(`Data directory: ${path.resolve(DATA_DIR)}`);
  console.log(`Max file size: ${MAX_FILE_SIZE_MB} MB`);
  console.log(`Accounts configured: ${userStore.hasUsers() ? 'yes' : 'no (first-run setup enabled)'}`);
});
