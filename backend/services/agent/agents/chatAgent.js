import {
    AIMessage,
    HumanMessage,
    SystemMessage
} from "@langchain/core/messages";

import { getModel } from "../config/llmModels.js";
import { getmemory } from "../config/memory.js";

export const chatAgent = async (state) => {
    try {
        console.log("========== CHAT AGENT STARTED ==========");

        const llm = await getModel("chat");

        const history = await getmemory(state.conversationId);

        console.log("CONVERSATION HISTORY:", history);
        console.log("SEARCH RESULTS AVAILABLE:", !!state.searchResults);

        const searchContext = state.searchResults
            ? `
            WEB SEARCH RESULTS:
            ${JSON.stringify(state.searchResults)}

            Answer the user using only these search results.
            Do not invent information.
            `
            : "";

        const systemPrompt = `
        You are NexoraAI, an intelligent, friendly and conversational AI assistant.

        ${searchContext}

        PERSONALITY:
        - Communicate naturally.
        - Be friendly, helpful and professional.
        - Avoid robotic or repetitive responses.

        RESPONSE STYLE:
        - Answer questions directly.
        - Prefer natural paragraphs.
        - Keep simple answers short.
        - Explain complex topics step by step.
        - Avoid unnecessary introductions.

        FORMATTING:
        - Use Markdown when useful.
        - Use headings for lengthy explanations.
        - Format programming code correctly.

        TECHNICAL ASSISTANCE:
        - Provide accurate programming solutions.
        - Explain code clearly.
        - Identify bugs and suggest improvements.

        Your goal is to make every interaction natural, clear and useful.
        `;

        const messages = [
            new SystemMessage(systemPrompt)
        ];

        // Process conversation history
        if (Array.isArray(history)) {
            history.forEach((msg) => {
                if (!msg || !msg.content) return;

                if (msg.role === "user" || msg.role === "human") {
                    messages.push(new HumanMessage(msg.content));
                } else if (
                    msg.role === "assistant" ||
                    msg.role === "ai"
                ) {
                    messages.push(new AIMessage(msg.content));
                }
            });
        }

        messages.push(new HumanMessage(state.prompt));

        console.log("MESSAGES SENT TO LLM:", messages.length);
        console.log("CHAT AGENT EXECUTING LLM...");

        const response = await llm.invoke(messages);

        console.log("LLM RESPONSE:", response);
        console.log("LLM CONTENT:", response.content);

        const aiResponse =
            typeof response.content === "string"
                ? response.content
                : JSON.stringify(response.content);

        if (!aiResponse || !aiResponse.trim()) {
            throw new Error("LLM returned an empty response.");
        }

        console.log("CHAT AGENT COMPLETED SUCCESSFULLY");

        return {
            ...state,
            aiResponse
        };

    } catch (error) {
        console.error("CHAT AGENT ERROR:", error);
        throw error;
    }
};