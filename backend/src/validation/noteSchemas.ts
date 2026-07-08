import { z } from "zod";

// Shared rules kept in one place so create/update never drift apart.
const titleSchema = z
  .string({ required_error: "Title is required" })
  .trim()
  .min(1, "Title cannot be empty")
  .max(200, "Title must be 200 characters or fewer");

const contentSchema = z
  .string()
  .max(50_000, "Content must be 50,000 characters or fewer")
  .default("");

const tagsSchema = z
  .array(
    z
      .string()
      .trim()
      .min(1, "Tags cannot be empty strings")
      .max(50, "Each tag must be 50 characters or fewer")
  )
  .max(20, "A note can have at most 20 tags")
  .default([])
  .transform((tags) => Array.from(new Set(tags.map((t) => t.toLowerCase()))));

export const createNoteSchema = z.object({
  title: titleSchema,
  content: contentSchema,
  tags: tagsSchema,
});

// PATCH: everything optional, but if a field is present it must be valid.
export const updateNoteSchema = z.object({
  title: titleSchema.optional(),
  content: contentSchema.optional(),
  tags: tagsSchema.optional(),
});

export const listQuerySchema = z.object({
  search: z.string().trim().optional(),
  tag: z.string().trim().toLowerCase().optional(),
  sort: z.enum(["createdAt", "updatedAt", "title"]).default("updatedAt"),
  order: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
});

export type CreateNoteInput = z.infer<typeof createNoteSchema>;
export type UpdateNoteInput = z.infer<typeof updateNoteSchema>;
export type ListQueryInput = z.infer<typeof listQuerySchema>;
