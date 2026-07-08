import { useEffect, useState } from "react";

// Generic on purpose: the brief needs debouncing in two unrelated places
// (search input, autosave-while-editing). One hook, two call sites, instead
// of writing the setTimeout/clearTimeout dance twice.
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
