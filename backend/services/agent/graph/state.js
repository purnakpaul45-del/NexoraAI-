
import { Annotation } from "@langchain/langgraph";

export const agentState = Annotation.Root({

    // --------------------------------------------------
    // USER INPUT
    // --------------------------------------------------

    prompt: Annotation(),
    conversationId: Annotation(),

    // Uploaded file from Multer
    file: Annotation(),
    uploadedFiles: Annotation(),

    // --------------------------------------------------
    // AGENT ROUTING
    // --------------------------------------------------

    // Original agent selection from frontend:
    // auto, chat, coding, search, pdf, ppt, vision, etc.
    agent: Annotation(),

    // Final agent selected by router
    selectedAgent: Annotation(),

    // auto or manual
    routingMode: Annotation(),

    // Detected operation
    intent: Annotation(),

    routingError: Annotation(),

    // --------------------------------------------------
    // AI RESPONSE
    // --------------------------------------------------

    aiResponse: Annotation(),
    response: Annotation(),

    success: Annotation(),
    error: Annotation(),

    // --------------------------------------------------
    // SEARCH AGENT
    // --------------------------------------------------

    searchResults: Annotation(),
    searchError: Annotation(),

    // --------------------------------------------------
    // CODING AGENT
    // --------------------------------------------------

    code: Annotation(),
    language: Annotation(),

    // --------------------------------------------------
    // IMAGE GENERATION
    // --------------------------------------------------

    images: Annotation(),
    imageGenerated: Annotation(),
    imageError: Annotation(),

    // --------------------------------------------------
    // IMAGE ANALYSIS
    // --------------------------------------------------

    imageAnalysis: Annotation(),
    imageAnalyzed: Annotation(),

    // --------------------------------------------------
    // PDF PROCESSING AND RAG
    // --------------------------------------------------

    pdfContent: Annotation(),
    pdfAnalysis: Annotation(),
    pdfGenerated: Annotation(),
    pdfError: Annotation(),

    // --------------------------------------------------
    // POWERPOINT GENERATION
    // --------------------------------------------------

    pptData: Annotation(),
    pptGenerated: Annotation(),
    pptError: Annotation(),

    // --------------------------------------------------
    // GENERATED FILES
    // --------------------------------------------------

    // Stores generated PDF/PPT file information,
    // including file name, URL and file type.
    artifacts: Annotation(),

    // --------------------------------------------------
    // EXECUTION METADATA
    // --------------------------------------------------

    metadata: Annotation()
});
