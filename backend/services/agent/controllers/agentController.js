
import axios from "axios";
import { graph } from "../graph/graph.js";
import { addMessages } from "../config/memory.js";

export const agent = async (req, res) => {
    try {
        const {
            prompt,
            conversationId,
            agent: requestedAgent
        } = req.body;

        const file = req.file;

        // --------------------------------------------------
        // 1. VALIDATE REQUEST
        // --------------------------------------------------

        if (!conversationId || (!prompt?.trim() && !file)) {
            return res.status(400).json({
                success: false,
                message: "Prompt or file, and conversationId are required."
            });
        }

        const userPrompt =
            prompt?.trim() || "Please analyze the uploaded file.";

        console.log("\n========== AGENT REQUEST ==========");
        console.log("Prompt:", userPrompt);
        console.log("Requested Agent:", requestedAgent || "auto");
        console.log("File:", file?.originalname || "No file");
        console.log("MIME Type:", file?.mimetype || "N/A");

        // --------------------------------------------------
        // 2. SAVE USER MESSAGE
        // --------------------------------------------------

        await axios.post(
            `${process.env.CHAT_SERVICE}/save-message`,
            {
                conversationId,
                role: "user",
                content: userPrompt
            }
        );

        // --------------------------------------------------
        // 3. EXECUTE LANGGRAPH
        // --------------------------------------------------

        console.log("\n========== EXECUTING LANGGRAPH ==========");

        const result = await graph.invoke({
            prompt: userPrompt,
            conversationId,

            // Preserve original frontend selection.
            agent: requestedAgent || "auto",

            // Uploaded file
            file: file || null,

            // Initial state
            selectedAgent: "",
            routingMode: "",
            intent: "",

            aiResponse: "",
            success: false,

            images: [],
            artifacts: [],
            searchResults: [],

            code: "",
            language: "",

            imageAnalysis: "",
            pdfAnalysis: "",
            pptData: null
        });

        // --------------------------------------------------
        // 4. DEBUG GRAPH RESULT
        // --------------------------------------------------

        console.log("\n========== GRAPH DEBUG ==========");

        console.dir(result, { depth: null });

        console.log("Requested Agent:", requestedAgent || "auto");
        console.log("Executed Agent:", result?.selectedAgent);
        console.log("Routing Mode:", result?.routingMode);
        console.log("Intent:", result?.intent);
        console.log("AI Response:", result?.aiResponse);

        console.log("=================================\n");

        // --------------------------------------------------
        // 5. NORMALIZE AGENT OUTPUTS
        // --------------------------------------------------

        const images = Array.isArray(result?.images)
            ? result.images
            : [];

        const artifacts = Array.isArray(result?.artifacts)
            ? result.artifacts
            : [];

        const searchResults = Array.isArray(result?.searchResults)
            ? result.searchResults
            : [];

        // --------------------------------------------------
        // 6. EXTRACT AI RESPONSE
        // --------------------------------------------------

        let response = "";

        if (typeof result?.aiResponse === "string") {
            response = result.aiResponse.trim();

        } else if (typeof result?.response === "string") {
            response = result.response.trim();

        } else if (typeof result?.answer === "string") {
            response = result.answer.trim();
        }

        // --------------------------------------------------
        // 7. HANDLE ARTIFACT-ONLY RESPONSES
        // --------------------------------------------------

        if (!response && artifacts.length > 0) {
            response =
                "Your file has been generated successfully. You can download it below.";
        }

        if (!response && images.length > 0) {
            response =
                "Your image has been generated successfully.";
        }

        // --------------------------------------------------
        // 8. VALIDATE RESPONSE
        // --------------------------------------------------

        if (!response) {
            console.error("EMPTY AI RESPONSE");
            console.error("Executed Agent:", result?.selectedAgent);

            throw new Error(
                `AI response is empty. Executed agent: ${
                    result?.selectedAgent || "unknown"
                }. Check the agent's return value.`
            );
        }

        // --------------------------------------------------
        // 9. DETERMINE EXECUTION STATUS
        // --------------------------------------------------

        const operationSuccess = result?.success !== false;

        // --------------------------------------------------
        // 10. SAVE CONVERSATION MEMORY
        // --------------------------------------------------

        await addMessages(
            conversationId,
            "user",
            userPrompt
        );

        await addMessages(
            conversationId,
            "assistant",
            response
        );

        // --------------------------------------------------
        // 11. SAVE ASSISTANT MESSAGE
        // --------------------------------------------------

        await axios.post(
            `${process.env.CHAT_SERVICE}/save-message`,
            {
                conversationId,
                role: "assistant",
                content: response,
                images,
                artifacts
            }
        );

        // --------------------------------------------------
        // 12. PREPARE FRONTEND RESPONSE
        // --------------------------------------------------

        const finalResponse = {

            // General response
            success: operationSuccess,
            response,
            aiResponse: response,

            // Agent information
            agent: result?.selectedAgent || "chat",

            requestedAgent: requestedAgent || "auto",

            selectedAgent: result?.selectedAgent || "chat",

            routingMode: result?.routingMode || "auto",

            intent: result?.intent || null,

            // Image generation
            images,

            imageGenerated:
                result?.imageGenerated === true,

            imageError:
                result?.imageError || null,

            // Image analysis
            imageAnalysis:
                result?.imageAnalysis || null,

            imageAnalyzed:
                result?.imageAnalyzed === true,

            // PDF processing
            pdfAnalysis:
                result?.pdfAnalysis || null,

            pdfGenerated:
                result?.pdfGenerated === true,

            pdfError:
                result?.pdfError || null,

            // PPT generation
            pptData:
                result?.pptData || null,

            pptGenerated:
                result?.pptGenerated === true,

            pptError:
                result?.pptError || null,

            // Generated files
            artifacts,

            // Search
            searchResults,

            searchError:
                result?.searchError || null,

            // Coding
            code:
                result?.code || null,

            language:
                result?.language || null,

            // Other metadata
            uploadedFiles:
                result?.uploadedFiles || [],

            metadata:
                result?.metadata || null,

            error:
                result?.error || null
        };

        // --------------------------------------------------
        // 13. FINAL LOGS
        // --------------------------------------------------

        console.log("\n========== AGENT COMPLETED ==========");

        console.log("Executed Agent:", finalResponse.selectedAgent);
        console.log("Routing Mode:", finalResponse.routingMode);
        console.log("Intent:", finalResponse.intent);

        console.log("Success:", finalResponse.success);
        console.log("Images:", images.length);
        console.log("Artifacts:", artifacts.length);

        console.log("=====================================\n");

        // --------------------------------------------------
        // 14. RETURN RESPONSE
        // --------------------------------------------------

        return res.status(200).json(finalResponse);

    } catch (error) {

        console.error("\n========== AGENT ERROR ==========");
        console.error("Message:", error.message);
        console.error("Stack:", error.stack);
        console.error("=================================\n");

        return res.status(500).json({
            success: false,

            message:
                error.message || "Internal server error",

            error: error.message
        });
    }
};
