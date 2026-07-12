import { useEffect } from "react";

export interface Shortcut {
  key: string; // e.g. "n", "/", "Escape"
  meta?: boolean; // Cmd/Ctrl
  handler: (e: KeyboardEvent) => void;
  // Some shortcuts (Escape, Cmd+S) should fire even while focus is inside
  // a text input; most single-letter shortcuts (n, /) should not, or the
  // user couldn't type the letter "n" into a note.
  allowInInput?: boolean;
}

function isTypingTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || el.isContentEditable;
}

export function useKeyboardShortcuts(shortcuts: Shortcut[]) {
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      for (const s of shortcuts) {
        const metaMatches = s.meta ? e.metaKey || e.ctrlKey : true;
        if (e.key.toLowerCase() !== s.key.toLowerCase() || !metaMatches) continue;
        if (isTypingTarget(e.target) && !s.allowInInput) continue;
        e.preventDefault();
        s.handler(e);
        return;
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [shortcuts]);
}
