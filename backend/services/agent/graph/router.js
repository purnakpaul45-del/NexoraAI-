
import { getModel } from "../config/llmModels.js";

import {
    SystemMessage,
    HumanMessage
} from "@langchain/core/messages";

// --------------------------------------------------
// AVAILABLE AGENTS
// --------------------------------------------------

const VALID_AGENTS = [
    "chat",
    "search",
    "coding",
    "pdf",
    "ppt",
    "vision",
    "pdfRAG",
    "imageAnalyzer"
];

// --------------------------------------------------
// NORMALIZE AGENT NAME
// --------------------------------------------------

const normalizeAgent = (agent) => {
    if (!agent) return "auto";

    const normalized = agent.toString().trim().toLowerCase();

    const aliases = {
        image: "vision",
        imagegenerator: "vision",
        imageanalyzer: "imageAnalyzer",
        "pdf-rag": "pdfRAG",
        pdfrag: "pdfRAG"
    };

    return aliases[normalized] || normalized;
};

// --------------------------------------------------
// FILE DETECTION
// --------------------------------------------------

const getFileType = (file) => {
    if (!file) return null;

    const fileName = (
        file.originalname ||
        file.name ||
        ""
    ).toLowerCase();

    const mimeType = file.mimetype || file.type || "";

    if (
        mimeType === "application/pdf" ||
        fileName.endsWith(".pdf")
    ) {
        return "pdf";
    }

    if (
        mimeType.startsWith("image/") ||
        /\.(png|jpg|jpeg|webp|gif|bmp)$/i.test(fileName)
    ) {
        return "image";
    }

    return "unknown";
};

// --------------------------------------------------
// INTENT DETECTION
// --------------------------------------------------

const detectIntent = (prompt = "", fileType = null) => {
    const text = prompt.toLowerCase();

    // Image generation
    if (
        /\b(generate|create|draw|paint|design|make|render|illustrate)\b.*\b(image|picture|photo|illustration|artwork|logo|wallpaper|portrait|landscape|scenery)\b/i.test(text) ||
        /\b(generate|create|draw|design)\b.*\b(of|for|showing)\b/i.test(text)
    ) {
        return "generate_image";
    }

    // Image analysis
    if (
        fileType === "image" ||
        /\b(analyze|analyse|describe|explain|identify|understand)\b.*\b(image|picture|photo)\b/i.test(text)
    ) {
        return "analyze_image";
    }

    // PDF generation
    if (
        /\b(generate|create|make|export|prepare|convert)\b.*\b(pdf|document)\b/i.test(text) ||
        /\b(pdf|document)\b.*\b(generate|create|download)\b/i.test(text)
    ) {
        return "generate_pdf";
    }

    // PDF analysis
    if (
        fileType === "pdf" ||
        /\b(analyze|analyse|summarize|summarise|read|explain|extract)\b.*\b(pdf|document|file|chapter)\b/i.test(text)
    ) {
        return "analyze_pdf";
    }

    // PowerPoint generation
    if (
        /\b(generate|create|make|prepare|build)\b.*\b(ppt|pptx|presentation|slides|powerpoint)\b/i.test(text) ||
        /\b(ppt|pptx|presentation|slides|powerpoint)\b.*\b(generate|create|download)\b/i.test(text)
    ) {
        return "generate_ppt";
    }

    return null;
};

// --------------------------------------------------
// INTENT TO AGENT MAPPING
// --------------------------------------------------

const getAgentFromIntent = (intent) => {
    const mapping = {
        generate_image: "vision",
        analyze_image: "imageAnalyzer",
        generate_pdf: "pdf",
        analyze_pdf: "pdfRAG",
        generate_ppt: "ppt"
    };

    return mapping[intent] || null;
};

// --------------------------------------------------
// MAIN ROUTER
// --------------------------------------------------

export const router = async (state) => {
    try {
        console.log("\n========== AGENT ROUTER STARTED ==========");

        const prompt = state.prompt || "";

        // Preserve the original frontend selection.
        const requestedAgent = normalizeAgent(state.agent);

        const routingMode =
            requestedAgent === "auto" ? "auto" : "manual";

        const fileType = getFileType(state.file);

        const intent = detectIntent(prompt, fileType);

        console.log("ROUTING MODE:", routingMode);
        console.log("USER SELECTED AGENT:", requestedAgent);
        console.log("FILE TYPE:", fileType);
        console.log("DETECTED INTENT:", intent);

        // --------------------------------------------------
        // 1. MANUAL ROUTING
        // --------------------------------------------------

        if (routingMode === "manual") {
            if (!VALID_AGENTS.includes(requestedAgent)) {
                return {
                    selectedAgent: "chat",
                    routingMode,
                    intent,
                    routingError: `Invalid agent selection: ${requestedAgent}`
                };
            }

            console.log("MANUAL AGENT SELECTED:", requestedAgent);

            // Do not overwrite state.agent.
            // The selected agent must be respected.

            return {
                selectedAgent: requestedAgent,
                routingMode,
                intent
            };
        }

        // --------------------------------------------------
        // 2. AUTOMATIC INTENT ROUTING
        // --------------------------------------------------

        if (intent) {
            const selectedAgent = getAgentFromIntent(intent);

            console.log("INTENT-BASED ROUTING:", selectedAgent);

            return {
                selectedAgent,
                routingMode,
                intent
            };
        }

        // --------------------------------------------------
        // 3. AUTOMATIC FILE ROUTING
        // --------------------------------------------------

        if (fileType === "pdf") {
            return {
                selectedAgent: "pdfRAG",
                routingMode,
                intent: "analyze_pdf"
            };
        }

        if (fileType === "image") {
            return {
                selectedAgent: "imageAnalyzer",
                routingMode,
                intent: "analyze_image"
            };
        }

        // --------------------------------------------------
        // 4. LLM-BASED AUTOMATIC ROUTING
        // --------------------------------------------------

        const llm = await getModel("chat");

        const response = await llm.invoke([
            new SystemMessage(`
You are the intelligent routing engine for NexoraAI.

Select exactly ONE agent from this list:

chat
search
coding
pdf
ppt
vision
pdfRAG
imageAnalyzer

Agent responsibilities:

- chat: General conversations and explanations.
- search: Web searches and current information.
- coding: Programming, debugging and code generation.
- pdf: Generate downloadable PDF documents.
- ppt: Generate PowerPoint presentations.
- vision: Generate images from text prompts.
- pdfRAG: Analyze uploaded PDF documents.
- imageAnalyzer: Analyze uploaded images.

Rules:
1. Select coding for programming questions and code debugging.
2. Select search for current information or web research.
3. Select chat for general conversations.
4. Select pdf when the user wants to generate a PDF.
5. Select ppt when the user wants to generate a presentation.
6. Select vision when the user wants to generate an image.

Return ONLY the exact agent identifier.
Do not include explanations or additional text.
            `),

            new HumanMessage(prompt)
        ]);

        const selectedAgent = normalizeAgent(
            response.content.toString().trim()
        );

        const finalAgent = VALID_AGENTS.includes(selectedAgent)
            ? selectedAgent
            : "chat";

        console.log("LLM ROUTED AGENT:", finalAgent);

        return {
            selectedAgent: finalAgent,
            routingMode,
            intent: intent || "general"
        };

    } catch (error) {
        console.error("AGENT ROUTER ERROR:", error);

        return {
            selectedAgent: "chat",
            routingMode: "auto",
            intent: "general",
            routingError: error.message
        };
    }
};
