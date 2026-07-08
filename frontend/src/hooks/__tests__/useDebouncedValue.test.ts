import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useDebouncedValue } from "../useDebouncedValue";

describe("useDebouncedValue", () => {
  it("only updates after the delay elapses", () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(
      ({ value }) => useDebouncedValue(value, 300),
      { initialProps: { value: "a" } }
    );

    expect(result.current).toBe("a");

    rerender({ value: "ab" });
    // Not yet debounced — value should still be the old one.
    expect(result.current).toBe("a");

    act(() => {
      vi.advanceTimersByTime(299);
    });
    expect(result.current).toBe("a");

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current).toBe("ab");

    vi.useRealTimers();
  });

  it("resets the timer on rapid successive changes (debounce, not throttle)", () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(
      ({ value }) => useDebouncedValue(value, 300),
      { initialProps: { value: "a" } }
    );

    rerender({ value: "ab" });
    act(() => {
      vi.advanceTimersByTime(200);
    });
    rerender({ value: "abc" }); // resets the 300ms timer

    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(result.current).toBe("a"); // still not settled

    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(result.current).toBe("abc");

    vi.useRealTimers();
  });
});
