import { getModel } from "../config/llmModels.js";

export const pptAgent = async (state) => {
    try {
        const llm = await getModel("ppt");

        const prompt = `
You are a professional PowerPoint presentation designer.

Create a professional and informative presentation.

Return ONLY valid JSON.

Required JSON structure:

{
    "title": "Presentation title",
    "subtitle": "Presentation subtitle",
    "slides": [
        {
            "title": "Slide title",
            "points": [
                "First point",
                "Second point",
                "Third point",
                "Fourth point"
            ]
        }
    ]
}

STRICT RULES:
1. Generate exactly 6 content slides.
2. Every slide must contain 4 to 6 bullet points.
3. Every point must be a string.
4. Use double quotes for all JSON keys and string values.
5. Do not include trailing commas.
6. Do not include markdown.
7. Do not include explanations outside JSON.
8. Do not wrap JSON inside code blocks.
9. Ensure the JSON is syntactically valid.

Presentation topic:
${state.prompt}
`;

        console.log("PPT AGENT: Generating presentation...");

        const res = await llm.invoke(prompt);

        let rawOutput = res.content;

        // Handle providers that return content as an array
        if (Array.isArray(rawOutput)) {
            rawOutput = rawOutput
                .map(item => item.text || "")
                .join("");
        }

        if (typeof rawOutput !== "string" || !rawOutput.trim()) {
            throw new Error("LLM returned an empty PPT response.");
        }

        console.log("RAW PPT RESPONSE:", rawOutput);

        // Remove accidental markdown code fences
        rawOutput = rawOutput
            .replace(/^```json\s*/i, "")
            .replace(/^```\s*/i, "")
            .replace(/\s*```$/, "")
            .trim();

        // Extract JSON
        const start = rawOutput.indexOf("{");
        const end = rawOutput.lastIndexOf("}");

        if (start === -1 || end === -1) {
            throw new Error("LLM did not return valid JSON.");
        }

        const jsonString = rawOutput.substring(start, end + 1);

        const pptData = JSON.parse(jsonString);

        // Validate presentation structure
        if (
            !pptData.title ||
            !pptData.subtitle ||
            !Array.isArray(pptData.slides) ||
            pptData.slides.length !== 6
        ) {
            throw new Error("Invalid PPT structure. Expected exactly 6 slides.");
        }

        pptData.slides.forEach((slide, index) => {
            if (
                !slide.title ||
                !Array.isArray(slide.points) ||
                slide.points.length < 4 ||
                slide.points.length > 6 ||
                !slide.points.every(point => typeof point === "string")
            ) {
                throw new Error(`Invalid content in slide ${index + 1}.`);
            }
        });

        console.log("PPT GENERATED SUCCESSFULLY:", pptData.title);

        return {
            ...state,
            aiResponse: `Your presentation "${pptData.title}" is ready with ${pptData.slides.length} slides.`,
            pptData,
            images: []
        };

    } catch (error) {
        console.error("PPT AGENT ERROR:", error.message);
        throw error;
    }
};