import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import proxy from "express-http-proxy";
import cookieParser from "cookie-parser";
import morgan from "morgan";

import { getCurrentUser } from "./controllers/userController.js";
import protect from "./middleware/authMiddleware.js";
import { proxyWithHeader } from "./utils/proxyWithHeader.js";

dotenv.config();

const app = express();

const PORT = process.env.PORT || 8000;

if (!process.env.FRONTEND_URL) {
    throw new Error("FRONTEND_URL is missing");
}

if (!process.env.AUTH_SERVICE ||
    !process.env.CHAT_SERVICE ||
    !process.env.AGENT_SERVICE) {
    throw new Error("One or more backend service URLs are missing");
}

app.use(
    cors({
        origin: process.env.FRONTEND_URL,
        credentials: true
    })
);

app.use(morgan("combined"));
app.use(cookieParser());

app.use("/api/auth", proxy(process.env.AUTH_SERVICE));

app.use(
    "/api/chat",
    protect,
    proxyWithHeader(process.env.CHAT_SERVICE)
);

app.use(
    "/api/agent",
    protect,
    proxyWithHeader(process.env.AGENT_SERVICE)
);

app.get("/api/me", protect, getCurrentUser);

app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "NexoraAI Gateway is running"
    });
});

app.listen(PORT, "0.0.0.0", () => {
    console.log(`NexoraAI Gateway running on port ${PORT}`);
});