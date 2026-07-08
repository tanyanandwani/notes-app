import type { Request, Response, NextFunction } from "express";
import * as notesService from "../services/notesService.js";
import {
  createNoteSchema,
  updateNoteSchema,
  listQuerySchema,
} from "../validation/noteSchemas.js";

// Every handler follows the same pattern: parse/validate → call service →
// send response. Errors are thrown and caught by the central error
// middleware (see errorHandler.ts) rather than handled ad-hoc here.

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const query = listQuerySchema.parse(req.query);
    const result = await notesService.listNotes(query);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export function getOne(req: Request, res: Response, next: NextFunction) {
  try {
    const note = notesService.getNoteById(req.params.id);
    res.json(note);
  } catch (err) {
    next(err);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const input = createNoteSchema.parse(req.body);
    const note = await notesService.createNote(input);
    res.status(201).json(note);
  } catch (err) {
    next(err);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const input = updateNoteSchema.parse(req.body);
    const note = await notesService.updateNote(req.params.id, input);
    res.json(note);
  } catch (err) {
    next(err);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    await notesService.deleteNote(req.params.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

export function tags(_req: Request, res: Response) {
  res.json(notesService.listTags());
}
