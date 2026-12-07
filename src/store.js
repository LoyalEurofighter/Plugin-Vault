import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

export const DEFAULT_CATEGORIES = [
  'Plugin',
  'Mod',
  'Theme',
  'Config',
  'Tool',
  'Other',
];

const COMPOUND_EXTENSIONS = ['.tar.gz', '.tar.xz', '.tar.bz2', '.tar.zst'];

export function getExtension(filename) {
  const lower = filename.toLowerCase();
  for (const ext of COMPOUND_EXTENSIONS) {
    if (lower.endsWith(ext)) return ext;
  }
  return path.extname(lower);
}

export function sanitizeFilename(name) {
  const base = path.basename(String(name || 'file'));
  const cleaned = base.replace(/[\r\n\0<>:"/\\|?*]+/g, '_').trim();
  return cleaned || 'file';
}

export function slugify(text) {
  const slug = String(text || 'profile')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return slug || 'profile';
}

export function computeSha256(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', reject);
  });
}

export function createStore(dataDir) {
  const resolvedDir = path.resolve(dataDir);
  const filesDir = path.join(resolvedDir, 'files');
  const dbPath = path.join(resolvedDir, 'metadata.json');
  const profilesPath = path.join(resolvedDir, 'profiles.json');

  fs.mkdirSync(filesDir, { recursive: true });

  let items = [];
  if (fs.existsSync(dbPath)) {
    try {
      const raw = fs.readFileSync(dbPath, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.items)) {
        items = parsed.items;
      }
    } catch (err) {
      console.error('Failed to read metadata.json, starting fresh:', err.message);
      items = [];
    }
  }

  let profiles = [];
  if (fs.existsSync(profilesPath)) {
    try {
      const raw = fs.readFileSync(profilesPath, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.profiles)) {
        profiles = parsed.profiles;
      }
    } catch (err) {
      console.error('Failed to read profiles.json, starting fresh:', err.message);
      profiles = [];
    }
  }

  // Serialize writes so concurrent requests never corrupt JSON files
  let writeQueue = Promise.resolve();
  let profileWriteQueue = Promise.resolve();

  function persist() {
    const snapshot = JSON.stringify({ version: 1, items }, null, 2);
    writeQueue = writeQueue
      .then(async () => {
        const tmpPath = `${dbPath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
        await fsp.writeFile(tmpPath, snapshot, 'utf8');
        await fsp.rename(tmpPath, dbPath);
      })
      .catch((err) => {
        console.error('Failed to persist metadata.json:', err);
      });
    return writeQueue;
  }

  function persistProfiles() {
    const snapshot = JSON.stringify({ version: 1, profiles }, null, 2);
    profileWriteQueue = profileWriteQueue
      .then(async () => {
        const tmpPath = `${profilesPath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
        await fsp.writeFile(tmpPath, snapshot, 'utf8');
        await fsp.rename(tmpPath, profilesPath);
      })
      .catch((err) => {
        console.error('Failed to persist profiles.json:', err);
      });
    return profileWriteQueue;
  }

  return {
    filesDir,

    getFilePath(storedFilename) {
      const safe = path.basename(storedFilename);
      return path.join(filesDir, safe);
    },

    listItems() {
      return items.slice();
    },

    getItem(id) {
      return items.find((item) => item.id === id) || null;
    },

    async addItem(item) {
      items.unshift(item);
      await persist();
      return item;
    },

    async updateItem(id, patch) {
      const idx = items.findIndex((item) => item.id === id);
      if (idx === -1) return null;
      items[idx] = {
        ...items[idx],
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      await persist();
      return items[idx];
    },

    async deleteItem(id) {
      const idx = items.findIndex((item) => item.id === id);
      if (idx === -1) return null;
      const [removed] = items.splice(idx, 1);
      await persist();

      // Remove deleted item from any profiles referencing it
      let profilesChanged = false;
      for (const p of profiles) {
        if (Array.isArray(p.itemIds) && p.itemIds.includes(id)) {
          p.itemIds = p.itemIds.filter((x) => x !== id);
          profilesChanged = true;
        }
      }
      if (profilesChanged) {
        await persistProfiles();
      }

      const filePath = this.getFilePath(removed.storedFilename);
      try {
        await fsp.unlink(filePath);
      } catch (err) {
        if (err.code !== 'ENOENT') {
          console.error('Failed to delete file from disk:', err.message);
        }
      }
      return removed;
    },

    async incrementDownloads(id) {
      const item = items.find((entry) => entry.id === id);
      if (!item) return null;
      item.downloads = (item.downloads || 0) + 1;
      await persist();
      return item;
    },

    // Profiles / Modpacks
    listProfiles() {
      return profiles.slice();
    },

    getProfile(id) {
      return profiles.find((p) => p.id === id) || null;
    },

    async addProfile(profile) {
      profiles.unshift(profile);
      await persistProfiles();
      return profile;
    },

    async updateProfile(id, patch) {
      const idx = profiles.findIndex((p) => p.id === id);
      if (idx === -1) return null;
      profiles[idx] = {
        ...profiles[idx],
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      await persistProfiles();
      return profiles[idx];
    },

    async deleteProfile(id) {
      const idx = profiles.findIndex((p) => p.id === id);
      if (idx === -1) return null;
      const [removed] = profiles.splice(idx, 1);
      await persistProfiles();
      return removed;
    },

    async incrementProfileDownloads(id) {
      const profile = profiles.find((p) => p.id === id);
      if (!profile) return null;
      profile.downloads = (profile.downloads || 0) + 1;
      await persistProfiles();
      return profile;
    },

    getStats() {
      let totalSize = 0;
      let totalDownloads = 0;
      const categoryCounts = {};
      for (const item of items) {
        totalSize += item.size || 0;
        totalDownloads += item.downloads || 0;
        const cat = item.category || 'Other';
        categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
      }
      return {
        totalItems: items.length,
        totalProfiles: profiles.length,
        totalSize,
        totalDownloads,
        categoryCounts,
      };
    },
  };
}
