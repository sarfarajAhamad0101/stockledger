import { Router } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';
import { dbGet, dbRun } from '../db/index.js';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'change-this-secret';
const TOKEN_EXPIRY = '30d';

// Ensures exactly one login user exists, based on SHOP_USERNAME / SHOP_PASSWORD env vars.
// Safe to call every boot: if the env password changes, the stored hash is updated to match.
export async function ensureAdminUser() {
  const username = process.env.SHOP_USERNAME || 'admin';
  const password = process.env.SHOP_PASSWORD || 'changeme123';

  const existing = await dbGet('SELECT * FROM users WHERE username = ?', [username]);
  const hash = await bcrypt.hash(password, 10);

  if (!existing) {
    await dbRun('INSERT INTO users (id, username, password_hash) VALUES (?,?,?)', [uuid(), username, hash]);
    console.log(`Login user "${username}" created.`);
  } else {
    // keep the stored hash in sync with env var, in case the password was changed there
    const matches = await bcrypt.compare(password, existing.password_hash);
    if (!matches) {
      await dbRun('UPDATE users SET password_hash = ? WHERE id = ?', [hash, existing.id]);
      console.log(`Login password for "${username}" updated from environment variable.`);
    }
  }
}

router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'Username and password are required' });

  const user = await dbGet('SELECT * FROM users WHERE username = ?', [username]);
  if (!user) return res.status(401).json({ error: 'Invalid username or password' });

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) return res.status(401).json({ error: 'Invalid username or password' });

  const token = jwt.sign({ sub: user.id, username: user.username }, JWT_SECRET, { expiresIn: TOKEN_EXPIRY });
  res.json({ token, username: user.username });
});

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Not authenticated' });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    next();
  } catch {
    return res.status(401).json({ error: 'Session expired, please log in again' });
  }
}

export default router;
