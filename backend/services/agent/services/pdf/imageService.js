// Cloudflare FLUX.1 Schnell Image Generation

const IMAGE_MODEL = "@cf/black-forest-labs/flux-1-schnell";

const ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID;
const API_TOKEN = process.env.CLOUDFLARE_API_TOKEN;

const API_URL = `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT_ID}/ai/run/${IMAGE_MODEL}`;


/**
 * Generate a single image using Cloudflare FLUX
 *
 * @param {string} prompt
 * @returns {Promise<{buffer: Buffer, mimeType: string}>}
 */

export const generateImage = async (prompt) => {
    try {
        if (!prompt || typeof prompt !== "string") {
            throw new Error("A valid image prompt is required.");
        }

        if (!ACCOUNT_ID || !API_TOKEN) {
            throw new Error("Cloudflare credentials are missing.");
        }

        console.log("Generating image using Cloudflare FLUX...");

        const enhancedPrompt = `
Generate a professional educational illustration.

Requirements:
- High-quality visual composition.
- Clean and professional appearance.
- Suitable for an educational PDF.
- Accurate representation of the subject.
- Avoid unnecessary text.
- Landscape composition.

Image description:
${prompt}
`;

        const response = await fetch(API_URL, {
            method: "POST",

            headers: {
                "Authorization": `Bearer ${API_TOKEN}`,
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                prompt: enhancedPrompt,
                steps: 4,
                seed: Math.floor(Math.random() * 1000000)
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.errors?.[0]?.message ||
                `Cloudflare API error: ${response.status}`
            );
        }

        const imageData = result.result?.image;

        if (!imageData) {
            throw new Error("Cloudflare did not return an image.");
        }

        const imageBuffer = Buffer.from(imageData, "base64");

        if (!imageBuffer.length) {
            throw new Error("Generated image buffer is empty.");
        }

        console.log("Cloudflare image generated successfully.");

        return {
            buffer: imageBuffer,
            mimeType: "image/jpeg"
        };

    } catch (error) {
        console.error("IMAGE GENERATION ERROR:", error.message);
        throw error;
    }
};


/**
 * Generate images for PDF sections
 *
 * @param {Array} sections
 * @returns {Promise<Array>}
 */

export const generateImagesForPdf = async (sections) => {

    if (!Array.isArray(sections)) {
        throw new Error("PDF sections must be an array.");
    }

    const updatedSections = [];

    let generatedCount = 0;

    const MAX_IMAGES = 4;

    for (const section of sections) {

        const updatedSection = { ...section };

        if (
            !section.image ||
            !section.image.prompt ||
            generatedCount >= MAX_IMAGES
        ) {
            updatedSections.push(updatedSection);
            continue;
        }

        try {

            console.log(
                `Generating image for section: ${section.heading}`
            );

            const imageResult = await generateImage(
                section.image.prompt
            );

            updatedSection.image = {
                ...section.image,
                buffer: imageResult.buffer,
                mimeType: imageResult.mimeType
            };

            generatedCount++;

        } catch (error) {

            console.error(
                `Image failed for section "${section.heading}":`,
                error.message
            );

            if (section.image.required === true) {
                throw error;
            }

            updatedSection.image = {
                ...section.image,
                buffer: null,
                mimeType: null
            };
        }

        updatedSections.push(updatedSection);
    }

    console.log(
        `PDF image generation completed. Total images: ${generatedCount}`
    );

    return updatedSections;
};