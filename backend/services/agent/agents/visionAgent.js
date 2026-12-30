
import { generateCloudflareImage } from "../utils/Cloudflare.js";

// --------------------------------------------------
// IMAGE GENERATION INTENT DETECTION
// --------------------------------------------------

const isImageGenerationRequest = (prompt = "") => {

    const text = prompt.toLowerCase().trim();

    const patterns = [
        /\b(generate|create|draw|design|make|paint|render|produce|illustrate)\b.*\b(image|picture|photo|illustration|artwork|wallpaper|logo|scenery|scene|landscape|portrait|painting|sketch|art)\b/i,

        /\b(generate|create|draw|design|make|paint|render)\b.*\b(of|showing|featuring)\b/i,

        /\b(give me|show me|make me|create me)\b.*\b(image|picture|photo|art|scenery|landscape|wallpaper)\b/i
    ];

    return patterns.some(pattern => pattern.test(text));
};


// --------------------------------------------------
// GENERATE IMAGE
// --------------------------------------------------

const generateImage = async (state, prompt) => {

    try {

        console.log("\n========== IMAGE GENERATION ==========");
        console.log("IMAGE PROMPT:", prompt);

        const generatedImage = await generateCloudflareImage(prompt);

        if (!generatedImage) {
            throw new Error("Cloudflare returned an empty image response.");
        }

        // Normalize image response
        let imageUrl = generatedImage;

        if (typeof generatedImage === "object") {

            imageUrl =
                generatedImage.url ||
                generatedImage.imageUrl ||
                generatedImage.image ||
                generatedImage.data;

        }

        if (!imageUrl) {
            throw new Error("Generated image URL or data is missing.");
        }

        console.log("IMAGE GENERATED SUCCESSFULLY");

        return {

            aiResponse: "Your image has been generated successfully!",

            images: [imageUrl],

            imageGenerated: true,

            imageError: null,

            success: true

        };

    } catch (error) {

        console.error("IMAGE GENERATION ERROR:", error);

        return {

            aiResponse: `I couldn't generate your image. ${error.message || "Please try again."}`,

            images: [],

            imageGenerated: false,

            imageError: error.message || "Image generation failed.",

            success: false

        };

    }

};


// --------------------------------------------------
// MAIN VISION AGENT
// --------------------------------------------------

export const visionAgent = async (state) => {

    try {

        const prompt = state.prompt || "";

        console.log("\n========== VISION AGENT ==========");
        console.log("USER PROMPT:", prompt);
        console.log("DETECTED INTENT:", state.intent);

        if (!prompt.trim()) {

            return {
                aiResponse: "Please describe the image you want to generate.",
                images: [],
                imageGenerated: false,
                success: false
            };

        }

        // Prefer intent detected by LangGraph router
        const isGeneration =
            state.intent === "generate_image" ||
            isImageGenerationRequest(prompt);

        if (isGeneration) {

            return await generateImage(state, prompt);

        }

        return {

            aiResponse:
                "I can generate images from text descriptions. Please describe the image you want.",

            images: [],

            imageGenerated: false,

            success: false

        };

    } catch (error) {

        console.error("VISION AGENT ERROR:", error);

        return {

            aiResponse:
                "Something went wrong while processing your image-generation request.",

            images: [],

            imageGenerated: false,

            imageError: error.message,

            success: false

        };

    }

};
