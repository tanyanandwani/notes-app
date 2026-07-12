import type { SortField, SortOrder, TagCount } from "../types/note";

interface FilterBarProps {
  tags: TagCount[];
  activeTag: string | null;
  onTagChange: (tag: string | null) => void;
  sort: SortField;
  order: SortOrder;
  onSortChange: (sort: SortField, order: SortOrder) => void;
}

const SORT_OPTIONS: { label: string; sort: SortField; order: SortOrder }[] = [
  { label: "Last edited", sort: "updatedAt", order: "desc" },
  { label: "Newest first", sort: "createdAt", order: "desc" },
  { label: "Oldest first", sort: "createdAt", order: "asc" },
  { label: "Title A–Z", sort: "title", order: "asc" },
];

export function FilterBar({
  tags,
  activeTag,
  onTagChange,
  sort,
  order,
  onSortChange,
}: FilterBarProps) {
  return (
    <div className="flex flex-col gap-2 border-b border-line px-3 py-2">
      <select
        aria-label="Sort notes by"
        value={`${sort}:${order}`}
        onChange={(e) => {
          const [s, o] = e.target.value.split(":") as [SortField, SortOrder];
          onSortChange(s, o);
        }}
        className="rounded-sm border border-line bg-white px-2 py-1 font-mono text-xs text-ink-soft"
      >
        {SORT_OPTIONS.map((opt) => (
          <option key={opt.label} value={`${opt.sort}:${opt.order}`}>
            {opt.label}
          </option>
        ))}
      </select>

      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by tag">
          {activeTag && (
            <button
              onClick={() => onTagChange(null)}
              className="rounded-sm border border-moss bg-moss/10 px-2 py-0.5 font-mono text-[11px] text-moss-dark"
            >
              × clear
            </button>
          )}
          {tags.map((t) => (
            <button
              key={t.tag}
              onClick={() => onTagChange(activeTag === t.tag ? null : t.tag)}
              aria-pressed={activeTag === t.tag}
              className={`rounded-sm border px-2 py-0.5 font-mono text-[11px] transition-colors ${
                activeTag === t.tag
                  ? "border-moss bg-moss text-white"
                  : "border-line bg-paper-dim text-ink-soft hover:border-moss/50"
              }`}
            >
              {t.tag} <span className="opacity-60">{t.count}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
