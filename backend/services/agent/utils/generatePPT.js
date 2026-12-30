import pptxgen from "pptxgenjs";

const generatePptx = async (pptData) => {
    try {

        // =====================================
        // VALIDATE PRESENTATION DATA
        // =====================================

        if (
            !pptData ||
            !Array.isArray(pptData.slides) ||
            pptData.slides.length !== 6
        ) {
            throw new Error("Invalid presentation data. Expected 6 slides.");
        }

        pptData.slides.forEach((slide, index) => {

            if (
                !slide.title ||
                !Array.isArray(slide.points) ||
                slide.points.length < 4 ||
                slide.points.length > 6
            ) {
                throw new Error(`Invalid content in slide ${index + 1}`);
            }

        });


        // =====================================
        // INITIALIZE POWERPOINT
        // =====================================

        const pptx = new pptxgen();

        pptx.layout = "LAYOUT_WIDE";
        pptx.author = "NexoraAI";
        pptx.subject = pptData.subtitle || "";
        pptx.title = pptData.title || "AI Presentation";
        pptx.company = "NexoraAI";
        pptx.lang = "en-US";

        pptx.theme = {
            headFontFace: "Aptos Display",
            bodyFontFace: "Aptos",
            lang: "en-US"
        };


        // =====================================
        // COVER SLIDE
        // =====================================

        const cover = pptx.addSlide();

        cover.background = {
            color: "101827"
        };

        cover.addText("NEXORAAI", {
            x: 0.7,
            y: 0.5,
            w: 3,
            h: 0.4,
            fontSize: 16,
            bold: true,
            color: "38BDF8",
            charSpacing: 2
        });

        cover.addText(pptData.title || "AI Presentation", {
            x: 0.8,
            y: 2,
            w: 11,
            h: 1.5,
            fontSize: 34,
            bold: true,
            color: "FFFFFF",
            align: "center",
            valign: "mid",
            fit: "shrink"
        });

        cover.addText(pptData.subtitle || "", {
            x: 1.2,
            y: 3.8,
            w: 10.5,
            h: 0.8,
            fontSize: 18,
            color: "CBD5E1",
            align: "center",
            fit: "shrink"
        });

        cover.addText("Generated with NexoraAI", {
            x: 3,
            y: 6.5,
            w: 7,
            h: 0.4,
            fontSize: 12,
            color: "94A3B8",
            align: "center"
        });


        // =====================================
        // CONTENT SLIDES
        // =====================================

        pptData.slides.forEach((slideData, index) => {

            const slide = pptx.addSlide();

            slide.background = {
                color: "F8FAFC"
            };


            // HEADER

            slide.addShape(pptx.ShapeType.rect, {
                x: 0,
                y: 0,
                w: 13.33,
                h: 0.18,
                line: {
                    color: "2563EB",
                    transparency: 100
                },
                fill: {
                    color: "2563EB"
                }
            });


            // SLIDE NUMBER

            slide.addText(`${index + 1}`, {
                x: 11.8,
                y: 0.5,
                w: 0.8,
                h: 0.4,
                fontSize: 14,
                color: "2563EB",
                bold: true,
                align: "right"
            });


            // SLIDE TITLE

            slide.addText(slideData.title, {
                x: 0.7,
                y: 0.7,
                w: 11.5,
                h: 0.9,
                fontSize: 27,
                bold: true,
                color: "0F172A",
                fit: "shrink"
            });


            // DIVIDER

            slide.addShape(pptx.ShapeType.line, {
                x: 0.7,
                y: 1.75,
                w: 11.8,
                h: 0,
                line: {
                    color: "CBD5E1",
                    width: 1.5
                }
            });


            // BULLET POINTS

            const bulletItems = slideData.points.map(point => ({
                text: point,
                options: {
                    bullet: {
                        indent: 18
                    },
                    hanging: 4,
                    breakLine: true,
                    paraSpaceAfterPt: 18,
                    fontSize: 19,
                    color: "334155"
                }
            }));

            slide.addText(bulletItems, {
                x: 1,
                y: 2.2,
                w: 11,
                h: 3.8,
                valign: "mid",
                margin: 0.15,
                fit: "shrink",
                paraSpaceAfterPt: 18
            });


            // FOOTER

            slide.addText("NexoraAI", {
                x: 0.7,
                y: 7.05,
                w: 2,
                h: 0.2,
                fontSize: 10,
                color: "64748B"
            });

            slide.addText(
                `${index + 1} / ${pptData.slides.length}`,
                {
                    x: 11.5,
                    y: 7.05,
                    w: 1,
                    h: 0.2,
                    fontSize: 10,
                    color: "64748B",
                    align: "right"
                }
            );

        });


        // =====================================
        // GENERATE FILE NAME
        // =====================================

        const fileName = (pptData.title || "presentation")
            .replace(/[<>:"/\\|?*]/g, "")
            .trim()
            .replace(/\s+/g, "_");


        // =====================================
        // GENERATE PPTX BUFFER
        // =====================================

        const pptBuffer = await pptx.write({
            outputType: "nodebuffer"
        });


        if (!pptBuffer || pptBuffer.length === 0) {
            throw new Error("PowerPoint generation returned an empty file.");
        }


        console.log("PPT GENERATED SUCCESSFULLY!");

        console.log("File:", `${fileName}.pptx`);

        console.log("File size:", pptBuffer.length, "bytes");


        // =====================================
        // RETURN GENERATED FILE
        // =====================================

        return {
            buffer: pptBuffer,
            fileName: `${fileName}.pptx`
        };


    } catch (error) {

        console.error("PPT GENERATION ERROR:", error);

        throw error;

    }
};


export default generatePptx;