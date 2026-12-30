import express from "express";
import dotenv from "dotenv";
import connectdb from "./config/db.js";
import router from "./routes/chatroutes.js";

dotenv.config();

const port = process.env.PORT || 8002;

const app = express();

// Increase JSON payload limit to support Base64 images
app.use(express.json({ limit: "10mb" }));

app.use(express.urlencoded({
    extended: true,
    limit: "10mb"
}));

// Chat routes
app.use("/", router);

app.get("/", (req, res) => {
    res.json({
        message: "Hello from chat"
    });
});

app.listen(port, () => {
    console.log(`Chat service started at ${port}`);
    connectdb();
});