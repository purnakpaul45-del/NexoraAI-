
import "dotenv/config";

const IMAGE_MODEL = "@cf/black-forest-labs/flux-1-schnell";

const ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID;
const API_TOKEN = process.env.CLOUDFLARE_API_TOKEN;

const API_URL = `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT_ID}/ai/run/${IMAGE_MODEL}`;

// --------------------------------------------------
// GENERATE IMAGE USING CLOUDFLARE
// --------------------------------------------------

export const generateCloudflareImage = async (
    prompt,
    steps = 8
) => {

    try {

        // 1. Validate credentials
        if (!ACCOUNT_ID || !API_TOKEN) {
            throw new Error(
                "Cloudflare API credentials are missing."
            );
        }

        // 2. Validate prompt
        if (
            !prompt ||
            typeof prompt !== "string" ||
            !prompt.trim()
        ) {
            throw new Error(
                "Please provide a valid image prompt."
            );
        }

        if (prompt.length > 2048) {
            throw new Error(
                "Image prompt cannot exceed 2048 characters."
            );
        }

        // 3. Validate generation steps
        const validSteps = Math.min(
            8,
            Math.max(1, Number(steps) || 8)
        );

        console.log("\n========== CLOUDFLARE IMAGE API ==========");
        console.log("MODEL:", IMAGE_MODEL);
        console.log("PROMPT:", prompt);
        console.log("STEPS:", validSteps);

        // 4. API request with timeout
        const controller = new AbortController();

        const timeout = setTimeout(() => {
            controller.abort();
        }, 120000);

        let response;

        try {

            response = await fetch(API_URL, {

                method: "POST",

                headers: {
                    Authorization: `Bearer ${API_TOKEN}`,
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    prompt: prompt.trim(),
                    steps: validSteps
                }),

                signal: controller.signal

            });

        } finally {

            clearTimeout(timeout);

        }

        // 5. Handle HTTP errors
        if (!response.ok) {

            const errorText = await response.text();

            console.error(
                "CLOUDFLARE API ERROR:",
                errorText
            );

            throw new Error(
                `Cloudflare API failed (${response.status}): ${errorText}`
            );

        }

        // 6. Read response
        const result = await response.json();

        console.log(
            "CLOUDFLARE RESPONSE SUCCESS:",
            result?.success
        );

        // 7. Validate response
        if (result?.success === false) {

            throw new Error(
                result.errors?.[0]?.message ||
                "Cloudflare image generation failed."
            );

        }

        const imageBase64 = result?.result?.image;

        if (
            !imageBase64 ||
            typeof imageBase64 !== "string"
        ) {

            console.error(
                "INVALID CLOUDFLARE RESPONSE:",
                result
            );

            throw new Error(
                "Cloudflare did not return valid image data."
            );

        }

        // 8. Convert Base64 into data URL
        const imageUrl =
            `data:image/jpeg;base64,${imageBase64}`;

        console.log(
            "IMAGE GENERATED SUCCESSFULLY"
        );

        console.log("==========================================\n");

        return imageUrl;

    } catch (error) {

        console.error(
            "CLOUDFLARE IMAGE GENERATION ERROR:",
            error.message
        );

        if (error.name === "AbortError") {
            throw new Error(
                "Cloudflare image generation timed out. Please try again."
            );
        }

        throw error;

    }

};

export default generateCloudflareImage;
