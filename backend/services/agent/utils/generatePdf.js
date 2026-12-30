
import PDFDocument from "pdfkit";

export const generatePdf = async (data) => {
    return new Promise((resolve, reject) => {
        try {
            if (!data || typeof data !== "object") {
                return reject(new Error("Invalid PDF data"));
            }

            const doc = new PDFDocument({
                size: "A4",
                margins: {
                    top: 55,
                    bottom: 55,
                    left: 55,
                    right: 55
                },
                bufferPages: true,
                info: {
                    Title: data.title || "Generated Document",
                    Author: "NexoraAI",
                    Creator: "NexoraAI"
                }
            });

            const chunks = [];

            doc.on("data", (chunk) => {
                chunks.push(chunk);
            });

            doc.on("end", () => {
                resolve(Buffer.concat(chunks));
            });

            doc.on("error", (error) => {
                reject(error);
            });

            // Document title
            doc.font("Helvetica-Bold")
                .fontSize(22)
                .text(data.title || "Generated Document", {
                    align: "center"
                });

            // Subtitle
            if (data.subtitle) {
                doc.moveDown(0.5);

                doc.font("Helvetica")
                    .fontSize(12)
                    .text(data.subtitle, {
                        align: "center"
                    });
            }

            doc.moveDown(2);

            // Generate sections
            for (const section of data.sections || []) {

                // Section heading
                if (section.heading) {
                    doc.moveDown();

                    doc.font("Helvetica-Bold")
                        .fontSize(16)
                        .text(section.heading, {
                            continued: false
                        });

                    doc.moveDown(0.5);
                }

                // Paragraphs
                for (const paragraph of section.paragraphs || []) {
                    if (!paragraph) continue;

                    doc.font("Helvetica")
                        .fontSize(11)
                        .text(String(paragraph), {
                            align: "justify",
                            lineGap: 4
                        });

                    doc.moveDown(0.7);
                }

                // Bullet points
                for (const point of section.points || []) {
                    if (!point) continue;

                    doc.font("Helvetica")
                        .fontSize(11)
                        .text(`•  ${String(point)}`, {
                            indent: 15,
                            lineGap: 3
                        });

                    doc.moveDown(0.3);
                }

                // Section image
                if (section.image?.buffer) {
                    try {
                        let imageBuffer = section.image.buffer;

                        // Handle serialized Node.js Buffer
                        if (
                            imageBuffer &&
                            imageBuffer.type === "Buffer" &&
                            Array.isArray(imageBuffer.data)
                        ) {
                            imageBuffer = Buffer.from(imageBuffer.data);
                        }

                        // Handle base64 image strings
                        if (typeof imageBuffer === "string") {
                            const base64 = imageBuffer.replace(
                                /^data:image\/\w+;base64,/,
                                ""
                            );

                            imageBuffer = Buffer.from(base64, "base64");
                        }

                        if (Buffer.isBuffer(imageBuffer)) {
                            doc.moveDown();

                            doc.image(imageBuffer, {
                                fit: [450, 220],
                                align: "center"
                            });

                            doc.moveDown();
                        }
                    } catch (imageError) {
                        console.error(
                            "PDF IMAGE ERROR:",
                            imageError.message
                        );
                    }
                }

                doc.moveDown();
            }

            // Add page numbers
            const range = doc.bufferedPageRange();

            for (let i = 0; i < range.count; i++) {
                doc.switchToPage(range.start + i);

                doc.font("Helvetica")
                    .fontSize(9)
                    .text(
                        `Page ${i + 1} of ${range.count}`,
                        55,
                        doc.page.height - 35,
                        {
                            align: "center",
                            width: doc.page.width - 110
                        }
                    );
            }

            // Finalize PDF
            doc.end();

        } catch (error) {
            reject(error);
        }
    });
};
