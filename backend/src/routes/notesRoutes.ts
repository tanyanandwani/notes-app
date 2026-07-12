import { Router } from "express";
import * as notes from "../controllers/notesController.js";

export const router = Router();

router.get("/notes", notes.list);
router.get("/notes/:id", notes.getOne);
router.post("/notes", notes.create);
router.patch("/notes/:id", notes.update);
router.delete("/notes/:id", notes.remove);
router.get("/tags", notes.tags);
