
import { StateGraph } from "@langchain/langgraph";

import { agentState } from "./state.js";
import { router } from "./router.js";

// Core Agents
import { chatAgent } from "../agents/chatAgent.js";
import { searchAgent } from "../agents/searchAgent.js";
import { codingAgent } from "../agents/codingAgent.js";

// File Generation Agents
import { pdfAgent } from "../agents/pdfAgent.js";
import { pptAgent } from "../agents/pptAgent.js";

// Vision Agents
import { visionAgent } from "../agents/visionAgent.js";
import { imageAnalyzeragent } from "../agents/imageAnalyzeragent.js";

// PDF Analysis
import { pdfRAG } from "../agents/pdfRAGagent.js";

// CREATE WORKFLOW
const workflow = new StateGraph(agentState);

// REGISTER NODES
workflow.addNode("router", router);

workflow.addNode("chat", chatAgent);
workflow.addNode("search", searchAgent);
workflow.addNode("coding", codingAgent);

workflow.addNode("pdf", pdfAgent);
workflow.addNode("ppt", pptAgent);

workflow.addNode("vision", visionAgent);
workflow.addNode("imageAnalyzer", imageAnalyzeragent);

workflow.addNode("pdfRAG", pdfRAG);

// STARTING POINT
workflow.addEdge("__start__", "router");

// CONDITIONAL ROUTING
const routeAgent = (state) => {

    const selectedAgent = state.selectedAgent || "chat";

    console.log("LANGGRAPH SELECTED AGENT:", selectedAgent);

    const validAgents = [
        "chat",
        "search",
        "coding",
        "pdf",
        "ppt",
        "vision",
        "pdfRAG",
        "imageAnalyzer"
    ];

    if (!validAgents.includes(selectedAgent)) {
        console.error("INVALID AGENT:", selectedAgent);
        return "chat";
    }

    return selectedAgent;
};

workflow.addConditionalEdges(
    "router",
    routeAgent,
    {
        chat: "chat",
        search: "search",
        coding: "coding",
        pdf: "pdf",
        ppt: "ppt",
        pdfRAG: "pdfRAG",
        vision: "vision",
        imageAnalyzer: "imageAnalyzer"
    }
);

// CONNECT AGENT OUTPUTS
const agentNodes = [
    "chat",
    "search",
    "coding",
    "pdf",
    "ppt",
    "pdfRAG",
    "vision",
    "imageAnalyzer"
];

agentNodes.forEach((node) => {
    workflow.addEdge(node, "__end__");
});

// COMPILE GRAPH
export const graph = workflow.compile();
