import { forwardRef } from "react";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
}

// Styled as a card-catalog drawer label to fit the index-card motif,
// rather than a generic rounded pill search box.
export const SearchBar = forwardRef<HTMLInputElement, SearchBarProps>(
  function SearchBar({ value, onChange }, ref) {
    return (
      <div className="relative">
        <label htmlFor="note-search" className="sr-only">
          Search notes
        </label>
        <input
          ref={ref}
          id="note-search"
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Search titles & content…"
          className="w-full rounded-sm border border-line bg-white px-3 py-2 text-sm placeholder:text-ink-soft/70 focus:border-moss"
        />
        {!value && (
          <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded-sm border border-line bg-paper-dim px-1.5 py-0.5 font-mono text-[10px] text-ink-soft">
            /
          </kbd>
        )}
      </div>
    );
  }
);
