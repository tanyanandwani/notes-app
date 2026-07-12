export function LoadingState() {
  return (
    <div
      className="flex flex-1 items-center justify-center p-10 text-ink-soft"
      role="status"
      aria-live="polite"
    >
      <span className="font-mono text-sm">Loading notes…</span>
    </div>
  );
}

export function EmptyState({
  hasFilters,
  onNewNote,
}: {
  hasFilters: boolean;
  onNewNote: () => void;
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-10 text-center">
      <p className="font-display text-xl text-ink">
        {hasFilters ? "No notes match" : "Nothing here yet"}
      </p>
      <p className="max-w-xs text-sm text-ink-soft">
        {hasFilters
          ? "Try a different search term or clear the tag filter."
          : "Start your first note — it's just a title and a blank page."}
      </p>
      {!hasFilters && (
        <button
          onClick={onNewNote}
          className="mt-2 rounded-sm bg-moss px-4 py-2 text-sm font-medium text-white hover:bg-moss-dark"
        >
          New note{" "}
          <kbd className="ml-1 rounded-sm bg-white/20 px-1 font-mono text-xs">
            N
          </kbd>
        </button>
      )}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div
      className="flex flex-1 flex-col items-center justify-center gap-3 p-10 text-center"
      role="alert"
    >
      <p className="font-display text-xl text-rust">Something went wrong</p>
      <p className="max-w-xs text-sm text-ink-soft">{message}</p>
      <button
        onClick={onRetry}
        className="rounded-sm border border-line px-4 py-2 text-sm hover:bg-paper-dim"
      >
        Try again
      </button>
    </div>
  );
}

export function OfflineBanner() {
  return (
    <div
      role="status"
      className="border-b border-line bg-highlight px-4 py-1.5 text-center font-mono text-xs text-ink"
    >
      You're offline — changes will fail to save until you're back online.
    </div>
  );
}
