import { Low } from "lowdb";
import { JSONFile } from "lowdb/node";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Note } from "../types/note.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

interface DbSchema {
  notes: Note[];
}

const dbPath = path.join(__dirname, "..", "..", "data", "db.json");
const adapter = new JSONFile<DbSchema>(dbPath);
export const db = new Low<DbSchema>(adapter, { notes: [] });

// lowdb requires an explicit read before first access; we do it once at
// startup and keep the whole dataset in memory after that (fine for a
// notes app's scale — this is the trade-off of "keep it simple" storage).
export async function initDb() {
  await db.read();
  db.data ||= { notes: [] };
  await db.write();
}
