
import {
    SystemMessage,
    HumanMessage
} from "@langchain/core/messages";

import { getModel } from "../config/llmModels.js";
import fs from "fs/promises";

// --------------------------------------------------
// IMAGE ANALYZER AGENT
// --------------------------------------------------

export const imageAnalyzeragent = async (state) => {

    try {

        console.log("\n========== IMAGE ANALYZER ==========");

        // 1. Get uploaded image
        const file = state.file;

        if (!file) {
            throw new Error("No image uploaded.");
        }

        // 2. Validate MIME type
        const mimeType = file.mimetype;

        if (!mimeType || !mimeType.startsWith("image/")) {
            throw new Error("Please upload a valid image file.");
        }

        // 3. Read image
        let imageBuffer;

        if (file.buffer) {

            // Multer memory storage
            imageBuffer = file.buffer;

        } else if (file.path) {

            // Multer disk storage
            imageBuffer = await fs.readFile(file.path);

        } else {

            throw new Error("Unable to access uploaded image.");

        }

        if (!imageBuffer || imageBuffer.length === 0) {
            throw new Error("Uploaded image is empty.");
        }

        // 4. Convert image to Base64
        const base64Image = imageBuffer.toString("base64");

        // 5. Get Gemini vision model
        const llm = await getModel("imageAnalyzer");

        if (!llm) {
            throw new Error("Image analysis model is unavailable.");
        }

        // 6. Get user prompt
        const prompt =
            state.prompt?.trim() ||
            "Describe this image in detail.";

        console.log("IMAGE:", file.originalname);
        console.log("MIME TYPE:", mimeType);
        console.log("USER PROMPT:", prompt);

        // 7. Prepare multimodal messages
        const messages = [

            new SystemMessage(`
                You are NexoraAI Image Analysis Agent.

                Carefully analyze the uploaded image.

                Your responsibilities include:

                1. Describe the image accurately.
                2. Identify visible objects, animals and surroundings.
                3. Read visible text using OCR capabilities.
                4. Explain charts, graphs and diagrams.
                5. Analyze screenshots and application interfaces.
                6. Identify programming errors in code screenshots.
                7. Explain technical diagrams.

                Important rules:

                - Only describe information visible in the image.
                - Do not invent missing information.
                - If something is unclear, mention that.
                - Structure your answer clearly.
                - Give detailed explanations when requested.
            `),

            new HumanMessage({

                content: [

                    {
                        type: "text",
                        text: prompt
                    },

                    {
                        type: "image_url",
                        image_url: `data:${mimeType};base64,${base64Image}`
                    }

                ]

            })

        ];

        // 8. Invoke Gemini
        const response = await llm.invoke(messages);

        // 9. Extract response
        let aiResponse = "";

        if (typeof response.content === "string") {

            aiResponse = response.content.trim();

        } else if (Array.isArray(response.content)) {

            aiResponse = response.content
                .filter(item => item.type === "text")
                .map(item => item.text || "")
                .join("\n")
                .trim();

        }

        if (!aiResponse) {
            throw new Error("Gemini returned an empty analysis.");
        }

        console.log("IMAGE ANALYSIS COMPLETED");
        console.log("====================================\n");

        // 10. Return result to LangGraph
        return {

            aiResponse,

            imageAnalysis: aiResponse,

            imageAnalyzed: true,

            imageError: null,

            success: true

        };

    } catch (error) {

        console.error(
            "IMAGE ANALYZER ERROR:",
            error.message
        );

        return {

            aiResponse: `Image analysis failed: ${error.message}`,

            imageAnalysis: null,

            imageAnalyzed: false,

            imageError: error.message,

            success: false

        };

    }

};
