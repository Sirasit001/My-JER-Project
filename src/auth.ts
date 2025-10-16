import bcrypt from 'bcrypt';
import { db } from './db.js';
import type { UserRow } from './db.js';

export async function createUser(username: string, password: string): Promise<number> {
  const passwordHash = await bcrypt.hash(password, 10);
  const stmt = db.prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)');
  const result = stmt.run(username, passwordHash);
  return Number(result.lastInsertRowid);
}

export async function verifyUser(username: string, password: string): Promise<UserRow | null> {
  const row = db.prepare('SELECT * FROM users WHERE username = ?').get(username) as UserRow | undefined;
  if (!row) return null;
  const ok = await bcrypt.compare(password, row.password_hash);
  return ok ? row : null;
}

