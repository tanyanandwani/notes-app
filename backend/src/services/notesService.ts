import { nanoid } from "nanoid";
import { db } from "../store/db.js";
import type { Note } from "../types/note.js";
import type {
  CreateNoteInput,
  UpdateNoteInput,
  ListQueryInput,
} from "../validation/noteSchemas.js";

// Thrown for domain errors (e.g. not found) so controllers can map them
// to the right HTTP status without services knowing about HTTP at all.
export class NotFoundError extends Error {
  constructor(message = "Note not found") {
    super(message);
    this.name = "NotFoundError";
  }
}

function activeNotes(): Note[] {
  return db.data!.notes.filter((n) => n.deletedAt === null);
}

export async function listNotes(query: ListQueryInput) {
  let notes = activeNotes();

  if (query.search) {
    const term = query.search.toLowerCase();
    notes = notes.filter(
      (n) =>
        n.title.toLowerCase().includes(term) ||
        n.content.toLowerCase().includes(term)
    );
  }

  if (query.tag) {
    notes = notes.filter((n) => n.tags.includes(query.tag!));
  }

  const dir = query.order === "asc" ? 1 : -1;
  notes = [...notes].sort((a, b) => {
    const field = query.sort;
    if (field === "title") return a.title.localeCompare(b.title) * dir;
    return (a[field] > b[field] ? 1 : a[field] < b[field] ? -1 : 0) * dir;
  });

  const total = notes.length;
  const totalPages = Math.max(1, Math.ceil(total / query.pageSize));
  const start = (query.page - 1) * query.pageSize;
  const items = notes.slice(start, start + query.pageSize);

  return {
    items,
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages,
  };
}

export function getNoteById(id: string): Note {
  const note = activeNotes().find((n) => n.id === id);
  if (!note) throw new NotFoundError();
  return note;
}

export async function createNote(input: CreateNoteInput): Promise<Note> {
  const now = new Date().toISOString();
  const note: Note = {
    id: nanoid(10),
    title: input.title,
    content: input.content,
    tags: input.tags,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };
  db.data!.notes.push(note);
  await db.write();
  return note;
}

export async function updateNote(
  id: string,
  input: UpdateNoteInput
): Promise<Note> {
  const note = db.data!.notes.find((n) => n.id === id && n.deletedAt === null);
  if (!note) throw new NotFoundError();

  if (input.title !== undefined) note.title = input.title;
  if (input.content !== undefined) note.content = input.content;
  if (input.tags !== undefined) note.tags = input.tags;
  note.updatedAt = new Date().toISOString();

  await db.write();
  return note;
}

export async function deleteNote(id: string): Promise<void> {
  const note = db.data!.notes.find((n) => n.id === id && n.deletedAt === null);
  if (!note) throw new NotFoundError();
  // Soft delete: keeps data around for a future trash/restore bonus feature.
  note.deletedAt = new Date().toISOString();
  await db.write();
}

export function listTags(): { tag: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const note of activeNotes()) {
    for (const tag of note.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count);
}
