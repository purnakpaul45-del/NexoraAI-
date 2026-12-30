import { QdrantVectorStore } from "@langchain/qdrant";
import { embeddings } from "./embeddings.js";
import dotenv from "dotenv";

dotenv.config();

export const vectorStore = async (docs, collectionName) => {
    try {
        const store = await QdrantVectorStore.fromDocuments(
            docs,
            embeddings,
            {
                url: process.env.QDRANT_URL,
                collectionName: collectionName || "langchainjs-testing",
                apiKey: process.env.QDRANT_API_KEY
            }
        );

        console.log("PDF documents successfully stored in Qdrant.");

        return store;

    } catch (error) {
        console.error("QDRANT VECTOR STORE ERROR:", error);
        throw error;
    }
};