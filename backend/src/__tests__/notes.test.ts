import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../app.js";
import { db, initDb } from "../store/db.js";

const app = createApp();

// Reset the in-memory dataset before every test so tests never leak
// state into each other (each test gets a clean slate of zero notes).
beforeEach(async () => {
  await initDb();
  db.data = { notes: [] };
  await db.write();
});

describe("POST /notes", () => {
  it("creates a note with valid input", async () => {
    const res = await request(app)
      .post("/notes")
      .send({ title: "First note", content: "hello", tags: ["Work", "work"] });

    expect(res.status).toBe(201);
    expect(res.body.title).toBe("First note");
    // duplicate tags (case-insensitive) should be deduped
    expect(res.body.tags).toEqual(["work"]);
    expect(res.body.id).toBeTruthy();
    expect(res.body.createdAt).toBe(res.body.updatedAt);
  });

  it("rejects an empty title with a clear validation error", async () => {
    const res = await request(app).post("/notes").send({ title: "  " });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(res.body.error.details.title).toBeDefined();
  });
});

describe("GET /notes", () => {
  beforeEach(async () => {
    await request(app)
      .post("/notes")
      .send({ title: "Apple pie recipe", content: "flour, sugar", tags: ["food"] });
    await request(app)
      .post("/notes")
      .send({ title: "Trip planning", content: "flights and apple maps", tags: ["travel"] });
    await request(app)
      .post("/notes")
      .send({ title: "Zebra facts", content: "black and white", tags: ["nature"] });
  });

  it("searches across title and content", async () => {
    const res = await request(app).get("/notes").query({ search: "apple" });
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(2);
  });

  it("filters by tag", async () => {
    const res = await request(app).get("/notes").query({ tag: "travel" });
    expect(res.body.total).toBe(1);
    expect(res.body.items[0].title).toBe("Trip planning");
  });

  it("sorts by title ascending", async () => {
    const res = await request(app)
      .get("/notes")
      .query({ sort: "title", order: "asc" });
    expect(res.body.items.map((n: any) => n.title)).toEqual([
      "Apple pie recipe",
      "Trip planning",
      "Zebra facts",
    ]);
  });

  it("paginates results", async () => {
    const res = await request(app)
      .get("/notes")
      .query({ pageSize: 2, page: 2 });
    expect(res.body.items.length).toBe(1);
    expect(res.body.totalPages).toBe(2);
  });
});

describe("PATCH /notes/:id", () => {
  it("updates only provided fields and bumps updatedAt", async () => {
    const created = await request(app)
      .post("/notes")
      .send({ title: "Original", content: "v1", tags: [] });

    await new Promise((r) => setTimeout(r, 5));

    const res = await request(app)
      .patch(`/notes/${created.body.id}`)
      .send({ content: "v2" });

    expect(res.status).toBe(200);
    expect(res.body.title).toBe("Original"); // untouched
    expect(res.body.content).toBe("v2");
    expect(res.body.updatedAt).not.toBe(created.body.updatedAt);
  });

  it("returns 404 for a nonexistent note", async () => {
    const res = await request(app).patch("/notes/does-not-exist").send({ title: "x" });
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });
});

describe("DELETE /notes/:id", () => {
  it("soft-deletes so the note no longer appears in listings", async () => {
    const created = await request(app)
      .post("/notes")
      .send({ title: "To delete", content: "", tags: [] });

    const del = await request(app).delete(`/notes/${created.body.id}`);
    expect(del.status).toBe(204);

    const list = await request(app).get("/notes");
    expect(list.body.total).toBe(0);
  });
});

describe("GET /tags", () => {
  it("returns unique tags with usage counts", async () => {
    await request(app).post("/notes").send({ title: "a", tags: ["work", "urgent"] });
    await request(app).post("/notes").send({ title: "b", tags: ["work"] });

    const res = await request(app).get("/tags");
    expect(res.body).toEqual(
      expect.arrayContaining([
        { tag: "work", count: 2 },
        { tag: "urgent", count: 1 },
      ])
    );
  });
});
