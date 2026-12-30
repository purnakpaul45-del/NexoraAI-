import express from "express";
import dotenv from "dotenv";
import cors from "cors";

dotenv.config();

const { default: connectdb } = await import("./config/db.js");
const { default: router } = await import("./routes/agentroutes.js");
const { default: compilerRoutes } = await import("./routes/compilerRoutes.js");
import pdfRoutes from "./routes/pdfRoutes.js";
import pptRoutes from "./routes/pptRoutes.js";
const port = process.env.PORT || 8003;

const app = express();

app.use(cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true
}));

app.use(express.json({ limit: "1mb" }));

// Agent routes
app.use("/", router);

// Compiler routes
app.use("/api/compiler", compilerRoutes);
app.use("/api/pdf",pdfRoutes)
app.use("/api/ppt",pptRoutes)

app.get("/", (req, res) => {
    res.json({
        message: "NexoraAI Agent Server is running"
    });
});

app.listen(port, async () => {
    console.log(`Agent started at ${port}`);

    try {
        await connectdb();
    } catch (error) {
        console.error("Database connection failed:", error);
    }
});