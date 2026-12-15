import Database from 'better-sqlite3';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DB_PATH = process.env.DB_PATH || path.join(ROOT, 'library.sqlite');

export function openDatabase(filename = DB_PATH) {
  const db = new Database(filename);
  db.pragma('foreign_keys = ON');
  db.pragma('journal_mode = WAL');
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL CHECK (role IN ('member','librarian'))
    );
    CREATE TABLE IF NOT EXISTS books (
      id INTEGER PRIMARY KEY, title TEXT NOT NULL, author TEXT NOT NULL,
      total_copies INTEGER NOT NULL CHECK(total_copies > 0),
      available_copies INTEGER NOT NULL CHECK(available_copies >= 0 AND available_copies <= total_copies)
    );
    CREATE TABLE IF NOT EXISTS loans (
      id INTEGER PRIMARY KEY, book_id INTEGER NOT NULL REFERENCES books(id),
      member_id INTEGER NOT NULL REFERENCES users(id),
      borrowed_at TEXT NOT NULL, due_at TEXT NOT NULL, returned_at TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_loans_member_active ON loans(member_id,returned_at);
    CREATE INDEX IF NOT EXISTS idx_loans_book_active ON loans(book_id,returned_at);
  `);
  return db;
}
