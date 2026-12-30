import express from "express";
import { generatePdfController } from "../controllers/pdfController.js";

const router = express.Router();

// Generate and download PDF
router.post("/generate", generatePdfController);

export default router;