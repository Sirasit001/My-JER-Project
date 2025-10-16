import Database from 'better-sqlite3';
import path from 'node:path';

const dbFilePath = path.join(process.cwd(), 'app.sqlite');
export const db = new Database(dbFilePath);

db.pragma('journal_mode = WAL');

// Users table
db.prepare(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )
`).run();

// Places and history tables
db.prepare(`
  CREATE TABLE IF NOT EXISTS places (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT
  )
`).run();

db.prepare(`
  CREATE TABLE IF NOT EXISTS place_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    place_id INTEGER NOT NULL,
    event_date TEXT NOT NULL,
    details TEXT NOT NULL,
    FOREIGN KEY(place_id) REFERENCES places(id)
  )
`).run();

// Seed sample data if none
const placeCount = db.prepare('SELECT COUNT(1) as c FROM places').get() as { c: number };
if (placeCount.c === 0) {
  const insertPlace = db.prepare('INSERT INTO places (name, description) VALUES (?, ?)');
  const insertHistory = db.prepare('INSERT INTO place_history (place_id, event_date, details) VALUES (?, ?, ?)');
  const tx = db.transaction(() => {
    const { lastInsertRowid: place1Id } = insertPlace.run('Ayutthaya Historical Park', 'UNESCO World Heritage Site in Thailand');
    const { lastInsertRowid: place2Id } = insertPlace.run('Sukhothai Historical Park', 'Ruins of the ancient city of Sukhothai');

    insertHistory.run(place1Id as number, '1351-03-04', 'Founded as the capital of Ayutthaya Kingdom');
    insertHistory.run(place1Id as number, '1767-04-07', 'City fell to Burmese army');
    insertHistory.run(place2Id as number, '1238-01-01', 'Established as the capital of Sukhothai Kingdom');
    insertHistory.run(place2Id as number, '1438-01-01', 'Annexed by Ayutthaya');
  });
  tx();
}

export type UserRow = { id: number; username: string; password_hash: string };
export type PlaceRow = { id: number; name: string; description: string | null };
export type PlaceHistoryRow = { id: number; place_id: number; event_date: string; details: string };

