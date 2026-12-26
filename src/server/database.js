import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const defaultDatabasePath = fileURLToPath(new URL("./data/students.sqlite", import.meta.url));
const databasePath = resolve(process.env.DATABASE_PATH || defaultDatabasePath);

mkdirSync(dirname(databasePath), { recursive: true });

export const database = new DatabaseSync(databasePath);

database.exec(`
  CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
    roll TEXT NOT NULL COLLATE NOCASE UNIQUE CHECK (length(roll) BETWEEN 1 AND 30),
    email TEXT NOT NULL CHECK (length(email) BETWEEN 1 AND 254),
    phone TEXT NOT NULL CHECK (length(phone) = 10),
    course TEXT NOT NULL CHECK (course IN ('BCA', 'B.Com', 'B.Sc', 'BBA', 'BA', 'MCA')),
    gender TEXT NOT NULL CHECK (gender IN ('Male', 'Female', 'Other')),
    address TEXT NOT NULL CHECK (length(address) BETWEEN 1 AND 300),
    status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive')),
    createdAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updatedAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
`);
