import { create } from "zustand";
import type { SortField, SortOrder } from "../types/note";

interface UiState {
  searchInput: string; // raw text as typed, updates every keystroke
  debouncedSearch: string; // what we actually query with
  activeTag: string | null;
  sort: SortField;
  order: SortOrder;
  selectedNoteId: string | null;
  page: number;

  setSearchInput: (value: string) => void;
  setDebouncedSearch: (value: string) => void;
  setActiveTag: (tag: string | null) => void;
  setSort: (sort: SortField, order: SortOrder) => void;
  setSelectedNoteId: (id: string | null) => void;
  setPage: (page: number) => void;
}

// One small store for everything the UI needs to remember that the server
// doesn't care about. Notably: NOT the notes themselves — that's React
// Query's job (see hooks/useNotesQueries.ts).
export const useUiStore = create<UiState>((set) => ({
  searchInput: "",
  debouncedSearch: "",
  activeTag: null,
  sort: "updatedAt",
  order: "desc",
  selectedNoteId: null,
  page: 1,

  setSearchInput: (value) => set({ searchInput: value }),
  setDebouncedSearch: (value) => set({ debouncedSearch: value, page: 1 }),
  setActiveTag: (tag) => set({ activeTag: tag, page: 1 }),
  setSort: (sort, order) => set({ sort, order }),
  setSelectedNoteId: (id) => set({ selectedNoteId: id }),
  setPage: (page) => set({ page }),
}));
