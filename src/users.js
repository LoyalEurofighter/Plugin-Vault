import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

export const ROLES = ['admin', 'uploader', 'viewer'];
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (typeof password !== 'string' || typeof storedHash !== 'string') return false;
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function sanitizeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    role: user.role,
    active: user.active !== false,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export function normalizeUsername(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '');
}

export function createUserStore(dataDir) {
  const resolvedDir = path.resolve(dataDir);
  const usersPath = path.join(resolvedDir, 'users.json');
  const sessionsPath = path.join(resolvedDir, 'sessions.json');

  fs.mkdirSync(resolvedDir, { recursive: true });

  let users = [];
  if (fs.existsSync(usersPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(usersPath, 'utf8'));
      if (Array.isArray(parsed.users)) users = parsed.users;
    } catch (err) {
      console.error('Failed to load users.json:', err.message);
    }
  }

  let sessions = {};
  if (fs.existsSync(sessionsPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(sessionsPath, 'utf8'));
      if (parsed && typeof parsed === 'object') {
        const now = Date.now();
        for (const [token, sess] of Object.entries(parsed)) {
          if (sess && sess.expiresAt > now) {
            sessions[token] = sess;
          }
        }
      }
    } catch (err) {
      console.error('Failed to load sessions.json:', err.message);
    }
  }

  let userWriteQueue = Promise.resolve();
  let sessionWriteQueue = Promise.resolve();

  function persistUsers() {
    const snapshot = JSON.stringify({ version: 1, users }, null, 2);
    userWriteQueue = userWriteQueue
      .then(async () => {
        const tmp = `${usersPath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
        await fsp.writeFile(tmp, snapshot, 'utf8');
        await fsp.rename(tmp, usersPath);
      })
      .catch((err) => console.error('Failed to persist users.json:', err));
    return userWriteQueue;
  }

  function persistSessions() {
    const snapshot = JSON.stringify(sessions, null, 2);
    sessionWriteQueue = sessionWriteQueue
      .then(async () => {
        const tmp = `${sessionsPath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
        await fsp.writeFile(tmp, snapshot, 'utf8');
        await fsp.rename(tmp, sessionsPath);
      })
      .catch((err) => console.error('Failed to persist sessions.json:', err));
    return sessionWriteQueue;
  }

  function countActiveAdmins() {
    return users.filter((u) => u.role === 'admin' && u.active !== false).length;
  }

  return {
    hasUsers() {
      return users.length > 0;
    },

    listUsers() {
      return users.map(sanitizeUser);
    },

    getById(id) {
      return users.find((u) => u.id === id) || null;
    },

    getByUsername(username) {
      const norm = normalizeUsername(username);
      return users.find((u) => u.username === norm) || null;
    },

    async createUser({ username, displayName, password, role = 'uploader', active = true }) {
      const norm = normalizeUsername(username);
      if (!norm || norm.length < 2 || norm.length > 32) {
        throw new Error('Username must be 2–32 characters (letters, numbers, ., _, -).');
      }
      if (this.getByUsername(norm)) {
        throw new Error(`Username "${norm}" is already taken.`);
      }
      if (typeof password !== 'string' || password.length < 6) {
        throw new Error('Password must be at least 6 characters.');
      }
      if (!ROLES.includes(role)) {
        throw new Error('Invalid role.');
      }

      const now = new Date().toISOString();
      const user = {
        id: `u_${crypto.randomBytes(5).toString('hex')}`,
        username: norm,
        displayName: String(displayName || norm).trim().slice(0, 60) || norm,
        role,
        active: Boolean(active),
        passwordHash: hashPassword(password),
        createdAt: now,
        updatedAt: now,
      };
      users.push(user);
      await persistUsers();
      return sanitizeUser(user);
    },

    async updateUser(id, patch) {
      const idx = users.findIndex((u) => u.id === id);
      if (idx === -1) return null;
      const target = users[idx];

      const nextUsername =
        patch.username !== undefined ? normalizeUsername(patch.username) : target.username;
      if (!nextUsername || nextUsername.length < 2 || nextUsername.length > 32) {
        throw new Error('Username must be 2–32 characters (letters, numbers, ., _, -).');
      }
      if (nextUsername !== target.username && this.getByUsername(nextUsername)) {
        throw new Error(`Username "${nextUsername}" is already taken.`);
      }

      const nextRole = patch.role !== undefined ? patch.role : target.role;
      if (!ROLES.includes(nextRole)) {
        throw new Error('Invalid role.');
      }

      const nextActive = patch.active !== undefined ? Boolean(patch.active) : target.active !== false;

      // Prevent removing or disabling the last active admin
      if (target.role === 'admin' && target.active !== false) {
        if ((nextRole !== 'admin' || !nextActive) && countActiveAdmins() <= 1) {
          throw new Error('Cannot demote or disable the last active admin account.');
        }
      }

      let nextHash = target.passwordHash;
      if (typeof patch.password === 'string' && patch.password.length > 0) {
        if (patch.password.length < 6) {
          throw new Error('Password must be at least 6 characters.');
        }
        nextHash = hashPassword(patch.password);
      }

      const nextDisplayName =
        patch.displayName !== undefined
          ? String(patch.displayName).trim().slice(0, 60) || nextUsername
          : target.displayName;

      users[idx] = {
        ...target,
        username: nextUsername,
        displayName: nextDisplayName,
        role: nextRole,
        active: nextActive,
        passwordHash: nextHash,
        updatedAt: new Date().toISOString(),
      };

      // If account was deactivated, invalidate its active sessions
      if (!nextActive) {
        await this.revokeUserSessions(id);
      }

      await persistUsers();
      return sanitizeUser(users[idx]);
    },

    async deleteUser(id) {
      const idx = users.findIndex((u) => u.id === id);
      if (idx === -1) return null;
      const target = users[idx];
      if (target.role === 'admin' && target.active !== false && countActiveAdmins() <= 1) {
        throw new Error('Cannot delete the last active admin account.');
      }
      users.splice(idx, 1);
      await this.revokeUserSessions(id);
      await persistUsers();
      return sanitizeUser(target);
    },

    async authenticate(username, password) {
      const user = this.getByUsername(username);
      if (!user || user.active === false) return null;
      if (!verifyPassword(password, user.passwordHash)) return null;
      return sanitizeUser(user);
    },

    async createSession(userId) {
      const token = crypto.randomBytes(32).toString('hex');
      sessions[token] = {
        userId,
        createdAt: Date.now(),
        expiresAt: Date.now() + SESSION_TTL_MS,
      };
      await persistSessions();
      return token;
    },

    getSessionUser(token) {
      if (!token) return null;
      const sess = sessions[token];
      if (!sess) return null;
      if (sess.expiresAt <= Date.now()) {
        delete sessions[token];
        persistSessions();
        return null;
      }
      const user = this.getById(sess.userId);
      if (!user || user.active === false) return null;
      return sanitizeUser(user);
    },

    async revokeSession(token) {
      if (token && sessions[token]) {
        delete sessions[token];
        await persistSessions();
      }
    },

    async revokeUserSessions(userId) {
      let changed = false;
      for (const [tok, sess] of Object.entries(sessions)) {
        if (sess.userId === userId) {
          delete sessions[tok];
          changed = true;
        }
      }
      if (changed) await persistSessions();
    },

    async bootstrapFromEnv(envUsername, envPassword) {
      if (users.length > 0) return null;
      if (!envUsername || !envPassword) return null;
      try {
        const created = await this.createUser({
          username: envUsername,
          displayName: envUsername,
          password: envPassword,
          role: 'admin',
          active: true,
        });
        console.log(`Bootstrapped initial admin account: ${created.username}`);
        return created;
      } catch (err) {
        console.error('Failed to bootstrap admin account:', err.message);
        return null;
      }
    },
  };
}
