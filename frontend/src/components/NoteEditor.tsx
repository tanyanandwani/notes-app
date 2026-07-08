import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import type { Note } from "../types/note";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { useUpdateNote, useDeleteNote } from "../hooks/useNotesQueries";
import { ConfirmDialog } from "./ConfirmDialog";

interface NoteEditorProps {
  note: Note;
  onDeleted: () => void;
}

type SaveStatus = "idle" | "saving" | "saved" | "error";

export function NoteEditor({ note, onDeleted }: NoteEditorProps) {
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [tagsText, setTagsText] = useState(note.tags.join(", "));
  const [showPreview, setShowPreview] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [status, setStatus] = useState<SaveStatus>("idle");

  const updateNote = useUpdateNote();
  const deleteNote = useDeleteNote();

  // When the selected note changes, reset the draft to match it —
  // otherwise switching notes would show stale text from the previous one.
  const lastLoadedId = useRef(note.id);
  useEffect(() => {
    if (lastLoadedId.current !== note.id) {
      setTitle(note.title);
      setContent(note.content);
      setTagsText(note.tags.join(", "));
      setStatus("idle");
      lastLoadedId.current = note.id;
    }
  }, [note]);

  const debouncedTitle = useDebouncedValue(title, 500);
  const debouncedContent = useDebouncedValue(content, 500);
  const debouncedTags = useDebouncedValue(tagsText, 500);

  // Autosave: fires only after the debounced values settle, and only if
  // they actually differ from what the server last had — otherwise
  // switching notes would trigger a spurious save of unchanged data.
  useEffect(() => {
    const parsedTags = debouncedTags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const changed =
      debouncedTitle !== note.title ||
      debouncedContent !== note.content ||
      parsedTags.join(",") !== note.tags.join(",");

    if (!changed || !debouncedTitle.trim()) return;

    setStatus("saving");
    updateNote.mutate(
      {
        id: note.id,
        input: {
          title: debouncedTitle,
          content: debouncedContent,
          tags: parsedTags,
        },
      },
      {
        onSuccess: () => setStatus("saved"),
        onError: () => setStatus("error"),
      }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedTitle, debouncedContent, debouncedTags]);

  function handleDelete() {
    deleteNote.mutate(note.id, { onSuccess: onDeleted });
    setConfirmOpen(false);
  }

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between gap-3 border-b border-line px-6 py-3">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Untitled"
          aria-label="Note title"
          className="min-w-0 flex-1 bg-transparent font-display text-2xl text-ink outline-none placeholder:text-ink-soft/50"
        />
        <div className="flex items-center gap-3">
          <SaveIndicator status={status} />
          <button
            onClick={() => setShowPreview((p) => !p)}
            aria-pressed={showPreview}
            className="rounded-sm border border-line px-2.5 py-1 font-mono text-xs text-ink-soft hover:bg-paper-dim"
          >
            {showPreview ? "Edit" : "Preview"}
          </button>
          <button
            onClick={() => setConfirmOpen(true)}
            aria-label="Delete note"
            className="rounded-sm border border-line px-2.5 py-1 font-mono text-xs text-rust hover:bg-rust/10"
          >
            Delete
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-4">
        {showPreview ? (
          <div className="prose prose-sm max-w-none font-sans text-ink">
            <ReactMarkdown>{content || "*Nothing to preview yet.*"}</ReactMarkdown>
          </div>
        ) : (
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write in Markdown…"
            aria-label="Note content"
            className="h-full w-full resize-none bg-transparent font-sans text-sm leading-relaxed text-ink outline-none placeholder:text-ink-soft/50"
          />
        )}
      </div>

      <footer className="border-t border-line px-6 py-2.5">
        <label htmlFor="note-tags" className="sr-only">
          Tags (comma-separated)
        </label>
        <input
          id="note-tags"
          value={tagsText}
          onChange={(e) => setTagsText(e.target.value)}
          placeholder="tags, comma, separated"
          className="w-full bg-transparent font-mono text-xs text-ink-soft outline-none placeholder:text-ink-soft/50"
        />
      </footer>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete this note?"
        description={`"${note.title || "Untitled"}" will be moved to trash. This can't be undone from here.`}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}

function SaveIndicator({ status }: { status: SaveStatus }) {
  const text: Record<SaveStatus, string> = {
    idle: "",
    saving: "Saving…",
    saved: "Saved",
    error: "Couldn't save",
  };
  if (!text[status]) return null;
  return (
    <span
      role="status"
      className={`font-mono text-xs ${
        status === "error" ? "text-rust" : "text-ink-soft"
      }`}
    >
      {text[status]}
    </span>
  );
}
