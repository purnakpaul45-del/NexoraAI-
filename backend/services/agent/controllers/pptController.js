import generatePptx from "../utils/generatePPT.js";

export const generatePpt = async (req, res) => {
    try {

        // Get PPT data from frontend
        const { pptData } = req.body;

        // Validate request
        if (
            !pptData ||
            !Array.isArray(pptData.slides) ||
            pptData.slides.length !== 6
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid presentation data."
            });
        }

        console.log("=================================");
        console.log("PPT FILE GENERATION STARTED");
        console.log("Title:", pptData.title);
        console.log("=================================");


        // Generate PowerPoint file
        const result = await generatePptx(pptData);

        if (!result || !result.buffer) {
            throw new Error("Failed to generate PowerPoint file.");
        }


        // Set response headers
        res.setHeader(
            "Content-Type",
            "application/vnd.openxmlformats-officedocument.presentationml.presentation"
        );

        res.setHeader(
            "Content-Disposition",
            `attachment; filename="${result.fileName}"`
        );

        res.setHeader(
            "Content-Length",
            result.buffer.length
        );


        console.log("PPT FILE GENERATED SUCCESSFULLY");
        console.log("Sending:", result.fileName);


        // Send PPTX buffer to frontend
        return res.status(200).send(result.buffer);

    } catch (error) {

        console.error("PPT DOWNLOAD ERROR:", error);

        return res.status(500).json({
            success: false,
            message: error.message || "PowerPoint generation failed."
        });

    }
};