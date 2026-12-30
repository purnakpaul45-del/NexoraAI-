import { getModel } from "../config/llmModels.js";
import { z } from "zod";

// ------------------------------------
// SCHEMAS
// ------------------------------------

const OutlineSchema = z.object({
    title: z.string(),
    subtitle: z.string(),
    sections: z.array(
        z.object({
            heading: z.string(),
            description: z.string()
        })
    )
});

const SectionSchema = z.object({
    heading: z.string(),
    paragraphs: z.array(z.string()),
    points: z.array(z.string()),
    image: z.object({
        required: z.boolean(),
        prompt: z.string(),
        caption: z.string()
    })
});

// ------------------------------------
// PDF AGENT
// ------------------------------------

export const pdfAgent = async (state) => {
    try {
        if (!state?.prompt || typeof state.prompt !== "string") {
            throw new Error("A valid PDF prompt is required.");
        }

        const requestedPages = Math.min(
            Math.max(Number(state.pages) || 10, 2),
            20
        );

        console.log("PDF AGENT STARTED");
        console.log("Requested pages:", requestedPages);

        const llm = await getModel("pdf");

        // STEP 1: Generate outline

        console.log("PDF AGENT: Generating outline");

        const structuredOutlineModel =
            llm.withStructuredOutput(OutlineSchema);

        const sectionCount = Math.max(
            4,
            Math.ceil(requestedPages * 0.8)
        );

        const outline = await structuredOutlineModel.invoke(`
Create a detailed educational document outline.

Topic: ${state.prompt}

Generate exactly ${sectionCount} sections.

The first section should introduce the topic.
The final section should provide a conclusion.

Return a detailed, logically ordered outline.
`);

        if (!outline.sections?.length) {
            throw new Error("Outline generation failed.");
        }

        console.log(
            "PDF AGENT: Outline generated:",
            outline.sections.length
        );

        // STEP 2: Generate sections

        const structuredSectionModel =
            llm.withStructuredOutput(SectionSchema);

        const generatedSections = [];

        const BATCH_SIZE = 2;

        for (
            let i = 0;
            i < outline.sections.length;
            i += BATCH_SIZE
        ) {
            const batch = outline.sections.slice(
                i,
                i + BATCH_SIZE
            );

            const results = await Promise.all(
                batch.map(async (section, batchIndex) => {
                    const sectionNumber = i + batchIndex;

                    console.log(
                        `Generating section ${sectionNumber + 1}`
                    );

                    const result = await structuredSectionModel.invoke(`
You are an expert educational writer.

Document topic: ${state.prompt}

Section heading: ${section.heading}

Section description: ${section.description}

Generate:
- 3 detailed paragraphs, approximately 80-100 words each.
- 3-4 informative bullet points.
- A relevant image prompt only if this is one of the first three sections.

Use accurate information, practical examples and clear language.

For sections without images, return:
required: false
prompt: ""
caption: ""
`);

                    return {
                        heading: section.heading,
                        paragraphs: result.paragraphs,
                        points: result.points,
                        image: {
                            required: false,
                            prompt: sectionNumber < 3
                                ? result.image?.prompt || ""
                                : "",
                            caption: sectionNumber < 3
                                ? result.image?.caption || ""
                                : ""
                        }
                    };
                })
            );

            generatedSections.push(...results);

            console.log(
                `Completed ${generatedSections.length}/${outline.sections.length} sections`
            );
        }

        // STEP 3: Final document

        const finalDocument = {
            title: outline.title,
            subtitle: outline.subtitle,
            requestedPages,
            sections: generatedSections
        };

        console.log("PDF AGENT COMPLETED");

        return {
            aiResponse: JSON.stringify(finalDocument)
        };

    } catch (error) {
        console.error("PDF AGENT ERROR:", error);
        throw error;
    }
};