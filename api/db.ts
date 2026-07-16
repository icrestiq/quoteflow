import { Database } from "bun:sqlite";
import path from "path";

const DB_PATH = path.join(path.dirname(import.meta.path), "..", "quoteflow.db");

let db: Database;

export function getDb(): Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.run("PRAGMA journal_mode = WAL");
    db.run("PRAGMA foreign_keys = ON");
    initSchema();
  }
  return db;
}

function initSchema() {
  const d = getDb();

  d.run(`
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      company TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  d.run(`
    CREATE TABLE IF NOT EXISTS quotes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      service_type TEXT NOT NULL,
      line_items TEXT NOT NULL DEFAULT '[]',
      labor_hours REAL NOT NULL DEFAULT 0,
      labor_rate REAL NOT NULL DEFAULT 0,
      materials_cost REAL NOT NULL DEFAULT 0,
      notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'draft',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      sent_at TEXT,
      responded_at TEXT,
      FOREIGN KEY (customer_id) REFERENCES customers(id)
    )
  `);

  d.run(`
    CREATE TABLE IF NOT EXISTS follow_ups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      quote_id INTEGER NOT NULL,
      type TEXT NOT NULL,
      sent_at TEXT NOT NULL DEFAULT (datetime('now')),
      responded_at TEXT,
      response TEXT,
      FOREIGN KEY (quote_id) REFERENCES quotes(id)
    )
  `);
}

export default getDb;
