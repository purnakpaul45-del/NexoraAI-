import { pdfAgent } from "../agents/pdfAgent.js";
import { generateImagesForPdf } from "../services/pdf/imageService.js";
import { generatePdf } from "../utils/generatePdf.js";

export const generatePdfController = async (req, res) => {
    try {
        const { prompt } = req.body;

        // Step 1: Validate prompt
        if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid prompt."
            });
        }

        console.log("PDF GENERATION REQUEST:", prompt);

        // Step 2: Generate document content
        const agentResponse = await pdfAgent({
            prompt: prompt.trim()
        });

        if (!agentResponse?.aiResponse) {
            throw new Error("PDF Agent returned an empty response.");
        }

        // Step 3: Parse AI response
        const pdfData =
            typeof agentResponse.aiResponse === "string"
                ? JSON.parse(agentResponse.aiResponse)
                : agentResponse.aiResponse;

        // Step 4: Validate generated content
        if (
            !pdfData.title ||
            !Array.isArray(pdfData.sections) ||
            pdfData.sections.length === 0
        ) {
            throw new Error("AI generated invalid PDF content.");
        }

        console.log("PDF CONTENT GENERATED:", pdfData.title);

        // Step 5: Generate images for PDF sections
        pdfData.sections = await generateImagesForPdf(
            pdfData.sections
        );

        console.log("PDF IMAGES GENERATED");

        // Step 6: Generate final PDF
        const pdfBuffer = await generatePdf(pdfData);

        if (!pdfBuffer || !pdfBuffer.length) {
            throw new Error("PDF generation failed.");
        }

        // Step 7: Send PDF to frontend
        const filename = `${pdfData.title
            .replace(/[^a-z0-9]/gi, "_")
            .toLowerCase()}.pdf`;

        res.setHeader("Content-Type", "application/pdf");

        res.setHeader(
            "Content-Disposition",
            `attachment; filename="${filename}"`
        );

        res.setHeader("Content-Length", pdfBuffer.length);

        console.log("PDF GENERATED SUCCESSFULLY");

        return res.status(200).send(pdfBuffer);

    } catch (error) {
        console.error("PDF CONTROLLER ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to generate PDF.",
            error: error.message
        });
    }
};