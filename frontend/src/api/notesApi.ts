import { apiFetch } from "./client";
import type {
  ListNotesParams,
  Note,
  PaginatedNotes,
  TagCount,
} from "../types/note";

export function fetchNotes(params: ListNotesParams): Promise<PaginatedNotes> {
  const search = new URLSearchParams();
  if (params.search) search.set("search", params.search);
  if (params.tag) search.set("tag", params.tag);
  search.set("sort", params.sort);
  search.set("order", params.order);
  search.set("page", String(params.page));
  search.set("pageSize", String(params.pageSize));
  return apiFetch<PaginatedNotes>(`/notes?${search.toString()}`);
}

export function fetchNote(id: string): Promise<Note> {
  return apiFetch<Note>(`/notes/${id}`);
}

export function createNote(input: {
  title: string;
  content?: string;
  tags?: string[];
}): Promise<Note> {
  return apiFetch<Note>("/notes", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateNote(
  id: string,
  input: Partial<{ title: string; content: string; tags: string[] }>
): Promise<Note> {
  return apiFetch<Note>(`/notes/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function deleteNote(id: string): Promise<void> {
  return apiFetch<void>(`/notes/${id}`, { method: "DELETE" });
}

export function fetchTags(): Promise<TagCount[]> {
  return apiFetch<TagCount[]>("/tags");
}
