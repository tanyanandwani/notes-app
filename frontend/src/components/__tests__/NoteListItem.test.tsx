import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { NoteListItem } from "../NoteListItem";
import type { Note } from "../../types/note";

const baseNote: Note = {
  id: "1",
  title: "Grocery list",
  content: "Buy milk and eggs",
  tags: ["errands"],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.000Z",
  deletedAt: null,
};

describe("NoteListItem", () => {
  it("renders the title, preview, and tags", () => {
    render(
      <ul>
        <NoteListItem
          note={baseNote}
          selected={false}
          searchTerm=""
          onSelect={vi.fn()}
        />
      </ul>
    );
    expect(screen.getByText("Grocery list")).toBeInTheDocument();
    expect(screen.getByText(/Buy milk and eggs/)).toBeInTheDocument();
    expect(screen.getByText("errands")).toBeInTheDocument();
  });

  it("wraps the matching search term in a <mark>", () => {
    render(
      <ul>
        <NoteListItem
          note={baseNote}
          selected={false}
          searchTerm="milk"
          onSelect={vi.fn()}
        />
      </ul>
    );
    const mark = screen.getByText("milk", { selector: "mark" });
    expect(mark.tagName).toBe("MARK");
  });

  it("falls back to 'Untitled' for a note with an empty title", () => {
    render(
      <ul>
        <NoteListItem
          note={{ ...baseNote, title: "" }}
          selected={false}
          searchTerm=""
          onSelect={vi.fn()}
        />
      </ul>
    );
    expect(screen.getByText("Untitled")).toBeInTheDocument();
  });
});
