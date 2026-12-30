import { generateCloudflareImage } from "./utils/Cloudflare.js";
import fs from "fs";

const test = async () => {
    try {
        const image = await generateCloudflareImage(
            "A cute golden retriever puppy playing in a green garden"
        );

        const base64Data = image.replace(
            /^data:image\/jpeg;base64,/,
            ""
        );

        fs.writeFileSync(
            "generated-dog.jpg",
            Buffer.from(base64Data, "base64")
        );

        console.log("IMAGE SAVED: generated-dog.jpg");

    } catch (error) {
        console.error("TEST FAILED:", error.message);
    }
};

test();