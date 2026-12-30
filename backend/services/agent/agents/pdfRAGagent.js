import fs from "fs";
import { PDFParse } from "pdf-parse";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { vectorStore } from "../config/vectorDb.js";
import { getModel } from "../config/llmModels.js";
import {
    HumanMessage,
    SystemMessage
} from "@langchain/core/messages";

export const pdfRAG = async (state) => {
    try {
        console.log("PDF RAG AGENT STARTED");

        // 1. Validate uploaded PDF
        if (!state.file || !state.file.path) {
            throw new Error("Please upload a PDF file.");
        }

        // 2. Read PDF
        const buffer = fs.readFileSync(state.file.path);

        // 3. Extract PDF text
        const pdf = new PDFParse({
            data: buffer
        });

        const result = await pdf.getText();
        const text = result.text;

        if (!text || !text.trim()) {
            throw new Error("No readable text found in the PDF.");
        }

        console.log("PDF TEXT EXTRACTED");
        console.log("PDF TEXT LENGTH:", text.length);

        // 4. Split PDF into chunks
        const splitter = new RecursiveCharacterTextSplitter({
            chunkSize: 1000,
            chunkOverlap: 200
        });

        const docs = await splitter.createDocuments(
            [text],
            [{
                source: state.file.originalname || "uploaded.pdf"
            }]
        );

        console.log("PDF CHUNKS:", docs.length);

        // 5. Create unique collection
        const collectionName = `pdf-${Date.now()}`;

        // 6. Store documents in Qdrant
        const store = await vectorStore(
            docs,
            collectionName
        );

        console.log("PDF STORED IN QDRANT");

        // 7. Detect general document-analysis requests
        const prompt = (state.prompt || "").trim();

        const generalAnalysisPatterns = [
            /^analyze( it| this| the document| the pdf)?[.!]?$/i,
            /^summarize( it| this| the document| the pdf)?[.!]?$/i,
            /^give me an overview[.!]?$/i,
            /^explain this document[.!]?$/i,
            /^what is this document about[?]?$/i,
            /^describe this pdf[.!?]?$/i
        ];

        const isGeneralAnalysis = generalAnalysisPatterns.some(
            pattern => pattern.test(prompt)
        );

        // 8. Retrieve context
        let relevantDocs;

        if (isGeneralAnalysis) {
            console.log("GENERAL PDF ANALYSIS MODE");

            // Use all chunks for complete document analysis
            relevantDocs = docs;
        } else {
            console.log("PDF QUESTION-ANSWERING MODE");

            relevantDocs = await store.similaritySearch(
                prompt,
                5
            );
        }

        console.log(
            "RETRIEVED CHUNKS:",
            relevantDocs.length
        );

        if (!relevantDocs || relevantDocs.length === 0) {
            return {
                ...state,
                aiResponse: "I couldn't find relevant information in the uploaded PDF.",
                collectionName,
                pdfChunks: docs.length,
                pdfProcessed: true
            };
        }

        // 9. Prepare PDF context
        const content = relevantDocs
            .map((doc, index) => {
                return `
Document Chunk ${index + 1}:

${doc.pageContent}
`;
            })
            .join("\n");

        // 10. Get LLM
        const llm = await getModel("pdf");

        // 11. Prepare messages
        const messages = [
            new SystemMessage(`
You are NexoraAI PDF Assistant.

Your task is to understand and analyze uploaded PDF documents.

STRICT RULES:

1. Use only the information provided in the PDF context.
2. Never invent facts or assume missing information.
3. For general analysis requests, provide a structured overview.
4. For specific questions, answer directly and accurately.
5. Include important topics, features, findings, and conclusions when relevant.
6. If information is genuinely unavailable, clearly mention that.
7. Do not use external knowledge.

For general document analysis, organize the answer using appropriate headings such as:

- Document Overview
- Main Topics
- Important Information
- Key Findings
- Conclusion

Avoid unnecessary sections when they are not relevant.
`),

            new HumanMessage(`
PDF CONTEXT:

${content}

USER REQUEST:

${prompt}

${isGeneralAnalysis
    ? "Analyze the uploaded PDF and provide a comprehensive, structured overview."
    : "Answer the user's question using the PDF context."
}
`)
        ];

        // 12. Generate answer
        const response = await llm.invoke(messages);

        const aiResponse =
            typeof response.content === "string"
                ? response.content.trim()
                : JSON.stringify(response.content);

        if (!aiResponse) {
            throw new Error("PDF model returned an empty response.");
        }

        console.log("PDF RAG COMPLETED");

        // 13. Return result
        return {
            ...state,
            aiResponse,
            collectionName,
            pdfChunks: docs.length,
            retrievedChunks: relevantDocs.length,
            pdfProcessed: true
        };

    } catch (error) {
        console.error("PDF RAG ERROR:", error);

        return {
            ...state,
            aiResponse: `Failed to analyze PDF: ${error.message}`,
            pdfProcessed: false,
            pdfError: error.message
        };
    }
};