
import "dotenv/config";
import { ChatGroq } from "@langchain/groq";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { ChatOpenRouter } from "@langchain/openrouter";

const groq = new ChatGroq({
    model: "openai/gpt-oss-120b",
    apiKey: process.env.GROQ_API_KEY,
    temperature: 0,
    maxTokens: 8192,
    maxRetries: 2
});

const gemini = new ChatGoogleGenerativeAI({
    model: "gemini-3.5-flash-lite",
    apiKey: process.env.GOOGLE_API_KEY,
    temperature: 0,
    maxOutputTokens: 2048,
    maxRetries: 2
});

const openrouter = new ChatOpenRouter({
    model: "deepseek/deepseek-chat",
    apiKey: process.env.OPENROUTER_API_KEY,
    temperature: 0,
    maxTokens: 8192,
    maxRetries: 2
});

export const getModel = async (agent) => {

    switch (agent) {

        case "chat":
        case "router":
            return groq;

        case "coding":
            return openrouter;

        case "search":
        case "pdf":
        case "ppt":
        case "image":
        case "imageAnalyzer":
            return gemini;

        default:
            throw new Error(`Invalid agent name: ${agent}`);
    }
};
