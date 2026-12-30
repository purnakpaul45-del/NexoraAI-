import express from "express";
import { generatePpt } from "../controllers/pptController.js";

const router = express.Router();

// Generate and download PowerPoint
router.post("/generate", generatePpt);

export default router;