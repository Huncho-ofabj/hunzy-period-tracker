import { SQLiteDatabase } from 'expo-sqlite';

export async function initializeCycleSchema(database: SQLiteDatabase): Promise<void> {
  await database.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS cycles (
      id TEXT PRIMARY KEY NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT
    );
    CREATE TABLE IF NOT EXISTS periods (
      id TEXT PRIMARY KEY NOT NULL,
      cycle_id TEXT REFERENCES cycles(id) ON DELETE CASCADE,
      start_date TEXT NOT NULL,
      end_date TEXT
    );
    CREATE TABLE IF NOT EXISTS daily_logs (
      date TEXT PRIMARY KEY NOT NULL,
      payload TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS cycle_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      payload TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    PRAGMA user_version = 1;
  `);
}
