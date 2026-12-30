import {
    SystemMessage,
    HumanMessage
} from "@langchain/core/messages";

import { searchTool } from "../config/tavily.js";
import { getModel } from "../config/llmModels.js";

export const searchAgent = async (state) => {
    try {
        console.log("\n========== SEARCH AGENT STARTED ==========");
        console.log("Search Query:", state.prompt);

        // 1. Execute Tavily Search
        const results = await searchTool.invoke({
            query: state.prompt
        });

        console.log("TAVILY RESULTS:");
        console.dir(results, { depth: 3 });

        // 2. Validate search results
        if (!results || (Array.isArray(results) && results.length === 0)) {
            return {
                aiResponse: "I couldn't find any relevant search results. Please try a different search query.",
                searchResults: [],
                images: [],
                searchError: "No search results found."
            };
        }

        // 3. Initialize Search LLM
        const llm = await getModel("search");

        // 4. Prepare search context
        const searchContext = JSON.stringify(results, null, 2);

        // 5. Create messages
        const messages = [
            new SystemMessage(`
                You are NexoraAI, an intelligent web research assistant.

                Answer the user's question using the provided web search results.

                RULES:
                - Use search results as your primary source.
                - Never invent facts.
                - If information is unavailable, clearly mention it.
                - Provide clear and useful explanations.
                - Include source URLs when available.
                - Organize lengthy answers with headings and bullet points.
                - Answer the user's actual question directly.
            `),

            new HumanMessage(`
                USER QUESTION:
                ${state.prompt}

                WEB SEARCH RESULTS:
                ${searchContext}

                Prepare an accurate answer based on these results.
            `)
        ];

        // 6. Generate AI response
        console.log("SEARCH LLM EXECUTING...");

        const response = await llm.invoke(messages);

        console.log("SEARCH LLM RESPONSE:");
        console.dir(response, { depth: 2 });

        // 7. Extract AI response
        const aiResponse =
            typeof response.content === "string"
                ? response.content.trim()
                : JSON.stringify(response.content);

        if (!aiResponse || !aiResponse.trim()) {
            throw new Error("Search LLM returned an empty response.");
        }

        console.log("SEARCH AGENT COMPLETED SUCCESSFULLY");

        // 8. Return LangGraph state
        return {
            aiResponse,
            searchResults: results,
            images: results?.images || [],
            searchError: null
        };

    } catch (error) {
        console.error("\n========== SEARCH AGENT ERROR ==========");
        console.error(error.stack || error);
        console.error("========================================");

        return {
            aiResponse: `I encountered an error while searching the web: ${error.message}`,
            searchResults: [],
            images: [],
            searchError: error.message || "Search failed."
        };
    }
};