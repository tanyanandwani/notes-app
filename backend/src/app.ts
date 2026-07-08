import express from "express";
import cors from "cors";
import { router as notesRoutes } from "./routes/notesRoutes.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get("/health", (_req, res) => res.json({ status: "ok" }));
  app.use("/", notesRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
