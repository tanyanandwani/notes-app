import { useEffect, useRef } from "react";
import { useUiStore } from "./store/useUiStore";
import {
  useNotesList,
  useTags,
  useCreateNote,
  useNote,
} from "./hooks/useNotesQueries";
import { useDebouncedValue } from "./hooks/useDebouncedValue";
import { useOnlineStatus } from "./hooks/useOnlineStatus";
import { useKeyboardShortcuts } from "./hooks/useKeyboardShortcuts";
import { SearchBar } from "./components/SearchBar";
import { FilterBar } from "./components/FilterBar";
import { NoteListItem } from "./components/NoteListItem";
import { NoteEditor } from "./components/NoteEditor";
import {
  LoadingState,
  EmptyState,
  ErrorState,
  OfflineBanner,
} from "./components/StatusViews";

const PAGE_SIZE = 20;

export default function App() {
  const {
    searchInput,
    debouncedSearch,
    activeTag,
    sort,
    order,
    selectedNoteId,
    page,
    setSearchInput,
    setDebouncedSearch,
    setActiveTag,
    setSort,
    setSelectedNoteId,
    setPage,
  } = useUiStore();

  const isOnline = useOnlineStatus();
  const searchRef = useRef<HTMLInputElement>(null);

  // Debounce the search box before it hits the query — this is the
  // "search (debounced)" requirement: we don't want to refetch on every
  // keystroke, only once typing pauses.
  const debouncedInput = useDebouncedValue(searchInput, 350);
  useEffect(() => {
    setDebouncedSearch(debouncedInput);
  }, [debouncedInput, setDebouncedSearch]);

  const listParams = {
    search: debouncedSearch || undefined,
    tag: activeTag || undefined,
    sort,
    order,
    page,
    pageSize: PAGE_SIZE,
  };

  const notesQuery = useNotesList(listParams);
  const tagsQuery = useTags();
  const selectedNoteQuery = useNote(selectedNoteId);
  const createNote = useCreateNote();

  function handleNewNote() {
    createNote.mutate(
      { title: "Untitled", content: "", tags: [] },
      {
        onSuccess: (created) => setSelectedNoteId(created.id),
      }
    );
  }

  useKeyboardShortcuts([
    { key: "n", handler: handleNewNote },
    { key: "/", handler: () => searchRef.current?.focus() },
    {
      key: "Escape",
      allowInInput: true,
      handler: () => {
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
      },
    },
  ]);

  const hasFilters = Boolean(debouncedSearch || activeTag);
  const items = notesQuery.data?.items ?? [];
  const totalPages = notesQuery.data?.totalPages ?? 1;

  return (
    <div className="flex h-screen flex-col">
      {!isOnline && <OfflineBanner />}
      <div className="flex flex-1 overflow-hidden">
        <aside className="flex w-80 shrink-0 flex-col border-r border-line bg-paper-dim/40">
          <div className="flex items-center justify-between gap-2 px-3 pt-3">
            <h1 className="font-display text-lg text-ink">Notes</h1>
            <button
              onClick={handleNewNote}
              className="rounded-sm bg-moss px-2.5 py-1 font-mono text-xs text-white hover:bg-moss-dark"
              aria-label="Create new note"
              title="New note (N)"
            >
              + New
            </button>
          </div>
          <div className="px-3 py-2">
            <SearchBar ref={searchRef} value={searchInput} onChange={setSearchInput} />
          </div>
          <FilterBar
            tags={tagsQuery.data ?? []}
            activeTag={activeTag}
            onTagChange={setActiveTag}
            sort={sort}
            order={order}
            onSortChange={setSort}
          />

          <div className="flex-1 overflow-y-auto">
            {notesQuery.isLoading ? (
              <LoadingState />
            ) : notesQuery.isError ? (
              <ErrorState
                message="Couldn't load your notes."
                onRetry={() => notesQuery.refetch()}
              />
            ) : items.length === 0 ? (
              <EmptyState hasFilters={hasFilters} onNewNote={handleNewNote} />
            ) : (
              <ul className="flex flex-col gap-2 p-3">
                {items.map((note) => (
                  <NoteListItem
                    key={note.id}
                    note={note}
                    selected={note.id === selectedNoteId}
                    searchTerm={debouncedSearch}
                    onSelect={() => setSelectedNoteId(note.id)}
                  />
                ))}
              </ul>
            )}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-line px-3 py-2 font-mono text-xs text-ink-soft">
              <button
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
                className="disabled:opacity-30"
              >
                ← Prev
              </button>
              <span>
                {page} / {totalPages}
              </span>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
                className="disabled:opacity-30"
              >
                Next →
              </button>
            </div>
          )}
        </aside>

        <main className="flex-1 overflow-hidden">
          {!selectedNoteId ? (
            <div className="flex h-full items-center justify-center text-center text-ink-soft">
              <p className="max-w-xs text-sm">
                Select a note, or press{" "}
                <kbd className="rounded-sm border border-line bg-white px-1 font-mono text-xs">
                  N
                </kbd>{" "}
                to start a new one.
              </p>
            </div>
          ) : selectedNoteQuery.isLoading ? (
            <LoadingState />
          ) : selectedNoteQuery.isError || !selectedNoteQuery.data ? (
            <ErrorState
              message="Couldn't load this note."
              onRetry={() => selectedNoteQuery.refetch()}
            />
          ) : (
            <NoteEditor
              key={selectedNoteQuery.data.id}
              note={selectedNoteQuery.data}
              onDeleted={() => setSelectedNoteId(null)}
            />
          )}
        </main>
      </div>
    </div>
  );
}
