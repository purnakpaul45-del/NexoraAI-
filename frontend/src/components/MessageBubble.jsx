import React, { useState } from "react";
import Markdown from "react-markdown";

import {
    FileText,
    Download,
    ExternalLink,
    Presentation,
    ChevronDown,
    ChevronUp,
    CheckCircle2,
    Image as ImageIcon
} from "lucide-react";

const MessageBubble = ({
    role,
    content,
    pdfUrl,
    filename,
    pptUrl,
    pptFilename,
    pptData,
    images = [],
    imageGenerated = false
}) => {
    const isUser = role === "user";

    const [showSlides, setShowSlides] = useState(false);

    // Download PDF
    const downloadPDF = () => {
        if (!pdfUrl) return;

        const link = document.createElement("a");
        link.href = pdfUrl;
        link.download = filename || "NexoraAI_Document.pdf";

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    // Download PowerPoint
    const downloadPPT = () => {
        if (!pptUrl) return;

        const link = document.createElement("a");
        link.href = pptUrl;
        link.download = pptFilename || "NexoraAI_Presentation.pptx";

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    // Download generated image
    const downloadImage = (image, index) => {
        if (!image) return;

        const link = document.createElement("a");
        link.href = image;
        link.download = `NexoraAI_Generated_Image_${index + 1}.jpg`;

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
            <div
                className={`max-w-[85%] px-4 py-3 rounded-2xl text-[13px] leading-relaxed ${
                    isUser
                        ? "bg-gradient-to-br from-indigo-500 to-violet-700 text-white rounded-tr-sm"
                        : "bg-white/[0.04] border border-white/[0.07] text-slate-200 rounded-tl-sm"
                }`}
            >

                {/* Normal Message */}
                {content && <Markdown>{content}</Markdown>}


                {/* Generated / Analyzed Images */}
                {images && images.length > 0 && (
                    <div className="mt-4 space-y-4">

                        {imageGenerated && (
                            <div className="flex items-center gap-2 text-emerald-400 text-xs">
                                <CheckCircle2 size={15} />
                                <span>Image generated successfully</span>
                            </div>
                        )}

                        {images.map((image, index) => {

                            const imageSrc =
                                typeof image === "string"
                                    ? image
                                    : image?.url ||
                                      (image?.data
                                          ? image.data.startsWith("data:")
                                              ? image.data
                                              : `data:${image.mimeType || "image/jpeg"};base64,${image.data}`
                                          : null);

                            if (!imageSrc) return null;

                            return (
                                <div
                                    key={index}
                                    className="overflow-hidden rounded-xl border border-white/10 bg-black/20"
                                >

                                    <div className="flex items-center gap-2 p-3 text-slate-300">
                                        <ImageIcon size={16} className="text-indigo-400" />

                                        <span className="text-xs font-medium">
                                            {imageGenerated
                                                ? "Generated Image"
                                                : "Uploaded Image"}
                                        </span>
                                    </div>

                                    <img
                                        src={imageSrc}
                                        alt={`NexoraAI image ${index + 1}`}
                                        className="w-full max-h-[450px] object-contain bg-black/20"
                                        loading="lazy"
                                    />

                                    <div className="p-3">
                                        <button
                                            onClick={() => downloadImage(imageSrc, index)}
                                            className="flex items-center justify-center gap-2 w-full px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 transition-all text-white text-xs font-medium"
                                        >
                                            <Download size={15} />
                                            Download Image
                                        </button>
                                    </div>

                                </div>
                            );
                        })}

                    </div>
                )}


                {/* PDF Preview */}
                {pdfUrl && (
                    <div className="mt-4 w-full min-w-[350px]">

                        <div className="flex items-center justify-between mb-3">

                            <div className="flex items-center gap-2">
                                <FileText size={20} className="text-indigo-400" />

                                <span className="font-medium text-slate-200">
                                    {filename || "Generated PDF"}
                                </span>
                            </div>

                            <button
                                onClick={downloadPDF}
                                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white"
                            >
                                <Download size={15} />
                                Download
                            </button>

                        </div>

                        <iframe
                            src={pdfUrl}
                            title="PDF Preview"
                            className="w-full h-[500px] rounded-lg bg-white"
                        />

                        <a
                            href={pdfUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center gap-2 mt-3 text-indigo-400 hover:text-indigo-300"
                        >
                            <ExternalLink size={14} />
                            Open PDF in new tab
                        </a>

                    </div>
                )}


                {/* PowerPoint Preview Card */}
                {pptData && pptUrl && (
                    <div className="mt-4 w-full min-w-[350px] max-w-[520px] rounded-xl border border-indigo-400/20 bg-gradient-to-br from-indigo-500/10 to-violet-500/10 overflow-hidden">

                        <div className="p-4">

                            <div className="flex items-center gap-3">

                                <div className="w-12 h-12 rounded-xl bg-orange-500/15 flex items-center justify-center">
                                    <Presentation
                                        size={25}
                                        className="text-orange-400"
                                    />
                                </div>

                                <div className="flex-1 min-w-0">

                                    <h3 className="font-semibold text-white text-sm truncate">
                                        {pptData.title}
                                    </h3>

                                    <p className="text-xs text-slate-400 mt-1">
                                        PowerPoint Presentation
                                    </p>

                                </div>

                            </div>

                            <p className="text-sm text-slate-300 mt-4">
                                {pptData.subtitle}
                            </p>

                            <div className="flex items-center gap-2 mt-4 text-emerald-400 text-xs">
                                <CheckCircle2 size={15} />
                                <span>Presentation generated successfully</span>
                            </div>

                            <div className="flex items-center justify-between mt-4 text-xs text-slate-400">

                                <span>
                                    {pptData.slides?.length || 0} Slides
                                </span>

                                <span>.PPTX File</span>

                            </div>

                            <button
                                onClick={downloadPPT}
                                className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 transition-all text-white font-medium"
                            >
                                <Download size={17} />
                                Download PowerPoint
                            </button>

                            <button
                                onClick={() => setShowSlides(!showSlides)}
                                className="w-full mt-3 flex items-center justify-center gap-2 py-2 text-indigo-400 hover:text-indigo-300 transition-colors"
                            >
                                {showSlides ? (
                                    <>
                                        Hide Slide Preview
                                        <ChevronUp size={16} />
                                    </>
                                ) : (
                                    <>
                                        Preview Slides
                                        <ChevronDown size={16} />
                                    </>
                                )}
                            </button>

                        </div>

                        {showSlides && (
                            <div className="border-t border-white/10 p-4 space-y-4">

                                {pptData.slides?.map((slide, index) => (
                                    <div
                                        key={index}
                                        className="rounded-lg bg-white/[0.04] border border-white/[0.06] p-3"
                                    >

                                        <div className="flex items-center gap-2 mb-3">
                                            <span className="text-xs font-semibold text-indigo-400">
                                                SLIDE {index + 1}
                                            </span>
                                        </div>

                                        <h4 className="font-semibold text-slate-100 mb-2">
                                            {slide.title}
                                        </h4>

                                        <ul className="space-y-2">
                                            {slide.points?.map((point, pointIndex) => (
                                                <li
                                                    key={pointIndex}
                                                    className="flex gap-2 text-xs text-slate-300"
                                                >
                                                    <span className="text-indigo-400">
                                                        •
                                                    </span>

                                                    <span>{point}</span>
                                                </li>
                                            ))}
                                        </ul>

                                    </div>
                                ))}

                            </div>
                        )}

                    </div>
                )}

            </div>
        </div>
    );
};

export default MessageBubble;