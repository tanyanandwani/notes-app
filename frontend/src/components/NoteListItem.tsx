import type { Note } from "../types/note";

interface NoteListItemProps {
  note: Note;
  selected: boolean;
  searchTerm: string;
  onSelect: () => void;
}

function highlight(text: string, term: string) {
  if (!term.trim()) return text;
  const parts = text.split(new RegExp(`(${escapeRegExp(term)})`, "ig"));
  return parts.map((part, i) =>
    part.toLowerCase() === term.toLowerCase() ? (
      <mark key={i}>{part}</mark>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

export function NoteListItem({
  note,
  selected,
  searchTerm,
  onSelect,
}: NoteListItemProps) {
  const isOptimistic = note.id.startsWith("optimistic-");
  const preview = note.content.replace(/[#*_`>-]/g, "").slice(0, 90);

  return (
    <li>
      <button
        onClick={onSelect}
        aria-current={selected}
        className={`index-card w-full px-3 pb-2.5 pl-5 pt-2.5 text-left transition-shadow hover:shadow-sm ${
          selected ? "ring-2 ring-moss" : ""
        } ${isOptimistic ? "opacity-60" : ""}`}
      >
        <div className="tear-rule flex items-baseline justify-between gap-2 pb-1.5">
          <h3 className="truncate font-display text-[15px] text-ink">
            {highlight(note.title || "Untitled", searchTerm)}
          </h3>
          <time
            dateTime={note.updatedAt}
            className="shrink-0 font-mono text-[10px] text-ink-soft"
          >
            {formatDate(note.updatedAt)}
          </time>
        </div>
        {preview && (
          <p className="mt-1.5 line-clamp-2 text-xs text-ink-soft">
            {highlight(preview, searchTerm)}
          </p>
        )}
        {note.tags.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {note.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-sm bg-paper-dim px-1.5 py-0.5 font-mono text-[10px] text-ink-soft"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </button>
    </li>
  );
}
