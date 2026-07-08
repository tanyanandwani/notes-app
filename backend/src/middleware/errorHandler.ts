import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { NotFoundError } from "../services/notesService.js";

// Every error response on this API has this exact shape, whether it's a
// validation failure, a 404, or an unexpected crash. The frontend can
// therefore handle errors generically in one place instead of guessing
// per-endpoint what an error looks like.
interface ErrorBody {
  error: {
    message: string;
    code: string;
    details?: Record<string, string[]>;
  };
}

export function notFoundHandler(_req: Request, res: Response) {
  res.status(404).json({
    error: { message: "Route not found", code: "ROUTE_NOT_FOUND" },
  } satisfies ErrorBody);
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof ZodError) {
    const details: Record<string, string[]> = {};
    for (const issue of err.issues) {
      const key = issue.path.join(".") || "_";
      (details[key] ??= []).push(issue.message);
    }
    res.status(400).json({
      error: {
        message: "Validation failed",
        code: "VALIDATION_ERROR",
        details,
      },
    } satisfies ErrorBody);
    return;
  }

  if (err instanceof NotFoundError) {
    res.status(404).json({
      error: { message: err.message, code: "NOT_FOUND" },
    } satisfies ErrorBody);
    return;
  }

  console.error(err);
  res.status(500).json({
    error: { message: "Internal server error", code: "INTERNAL_ERROR" },
  } satisfies ErrorBody);
}
