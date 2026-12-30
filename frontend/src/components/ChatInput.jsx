
import React, { useState, useRef, useEffect } from "react";
import axios from "axios";

import {
    Code2,
    FileText,
    Globe,
    ImageIcon,
    MessageSquare,
    Mic,
    Paperclip,
    Presentation,
    Send,
    Zap,
    FileSearch,
    ScanSearch,
    X,
    Volume2,
    VolumeX
} from "lucide-react";

import { useDispatch, useSelector } from "react-redux";

import sendMessages from "../features/sendMessages";
import { createConversation } from "../features/createConversation";
import { updateConversation } from "../features/updateConversation";

import {
    addMessages,
    setArtifacts
} from "../redux/messageSlice";

import {
    addConversation,
    setConvTitle,
    setSelectedConversation
} from "../redux/conversationSlice";


const API_URL = "http://localhost:8003";


const ChatInput = () => {

    const [value, setValue] = useState("");
    const [loading, setLoading] = useState(false);

    const [selectedAgent, setSelectedAgent] = useState("auto");
    const [selectedFile, setSelectedFile] = useState(null);

    const [isListening, setIsListening] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [voiceMode, setVoiceMode] = useState(false);

    const fileRef = useRef(null);
    const recognitionRef = useRef(null);
    const voiceBaseTextRef = useRef("");
    const voiceModeRef = useRef(false);
    const voiceTranscriptRef = useRef("");
    const voiceDebounceRef = useRef(null);

    const { selectedConversation } = useSelector(
        state => state.conversation
    );

    const dispatch = useDispatch();


    // =========================================
    // CLEAN UP VOICE SERVICES
    // =========================================

    useEffect(() => {

        return () => {

            voiceModeRef.current = false;

            if (voiceDebounceRef.current) {
                clearTimeout(voiceDebounceRef.current);
            }

            if (recognitionRef.current) {
                try {
                    recognitionRef.current.abort();
                } catch (error) {
                    console.debug("Speech recognition cleanup:", error);
                }

                recognitionRef.current = null;
            }

            if ("speechSynthesis" in window) {
                window.speechSynthesis.cancel();
            }

        };

    }, []);


    // =========================================
    // SELECT FEMALE-SOUNDING VOICE
    // =========================================

    const getFemaleVoice = () => {

        if (!("speechSynthesis" in window)) {
            return null;
        }

        const voices = window.speechSynthesis.getVoices();

        if (!voices.length) {
            return null;
        }

        const femaleVoicePatterns = [
            /female/i,
            /zira/i,
            /samantha/i,
            /susan/i,
            /karen/i,
            /google.*uk.*english.*female/i,
            /google.*us.*english.*female/i
        ];

        const preferredVoice = voices.find(voice =>
            femaleVoicePatterns.some(pattern =>
                pattern.test(voice.name)
            )
        );

        if (preferredVoice) {
            return preferredVoice;
        }

        const indianEnglishVoice = voices.find(voice =>
            voice.lang.toLowerCase() === "en-in"
        );

        if (indianEnglishVoice) {
            return indianEnglishVoice;
        }

        return voices.find(voice =>
            voice.lang.toLowerCase().startsWith("en")
        ) || voices[0];

    };


    // =========================================
    // SPEAK AI RESPONSE
    // =========================================

    const speakResponse = (text) => {

        if (!("speechSynthesis" in window)) {
            console.warn("Speech synthesis is not supported.");
            return;
        }

        if (!text || !text.trim()) return;

        window.speechSynthesis.cancel();

        const cleanText = text
            .replace(/```[\s\S]*?```/g, " Code block omitted. ")
            .replace(/`([^`]+)`/g, "$1")
            .replace(/[*#_~]/g, "")
            .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
            .replace(/https?:\/\/\S+/g, " ")
            .trim();

        if (!cleanText) return;

        const utterance = new SpeechSynthesisUtterance(cleanText);

        const voice = getFemaleVoice();

        if (voice) {
            utterance.voice = voice;
            utterance.lang = voice.lang;
        } else {
            utterance.lang = "en-IN";
        }

        utterance.rate = 1;
        utterance.pitch = 1.08;
        utterance.volume = 1;

        utterance.onstart = () => {
            setIsSpeaking(true);
        };

        utterance.onend = () => {
            setIsSpeaking(false);

            if (voiceModeRef.current) {
                setTimeout(() => {
                    if (
                        voiceModeRef.current &&
                        !window.speechSynthesis.speaking
                    ) {
                        startVoiceRecognition();
                    }
                }, 500);
            }
        };

        utterance.onerror = () => {
            setIsSpeaking(false);

            if (voiceModeRef.current) {
                setTimeout(() => {
                    if (
                        voiceModeRef.current &&
                        !window.speechSynthesis.speaking
                    ) {
                        startVoiceRecognition();
                    }
                }, 500);
            }
        };

        window.speechSynthesis.speak(utterance);

    };


    // =========================================
    // STOP SPEAKING
    // =========================================

    const stopSpeaking = () => {

        if ("speechSynthesis" in window) {
            window.speechSynthesis.cancel();
        }

        setIsSpeaking(false);

    };


    // =========================================
    // VOICE INPUT
    // =========================================

    const startVoiceRecognition = () => {

        const SpeechRecognition =
            window.SpeechRecognition ||
            window.webkitSpeechRecognition;

        if (!SpeechRecognition || !voiceModeRef.current) return;

        if (
            isSpeaking ||
            loading ||
            recognitionRef.current
        ) return;

        const recognition = new SpeechRecognition();

        recognition.lang = "en-IN";
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;

        recognitionRef.current = recognition;
        voiceTranscriptRef.current = "";

        recognition.onstart = () => {
            setIsListening(true);
            console.log("VOICE CONVERSATION: LISTENING");
        };

        recognition.onresult = (event) => {

            let finalChunk = "";
            let interimChunk = "";

            for (let i = event.resultIndex; i < event.results.length; i++) {

                const transcript =
                    event.results[i][0]?.transcript?.trim() || "";

                if (event.results[i].isFinal) {
                    finalChunk += `${transcript} `;
                } else {
                    interimChunk += `${transcript} `;
                }

            }

            if (finalChunk.trim()) {

                voiceTranscriptRef.current =
                    `${voiceTranscriptRef.current} ${finalChunk}`.trim();

                if (voiceDebounceRef.current) {
                    clearTimeout(voiceDebounceRef.current);
                }

                voiceDebounceRef.current = setTimeout(() => {

                    const transcript =
                        voiceTranscriptRef.current.trim();

                    if (!transcript || !voiceModeRef.current) return;

                    voiceTranscriptRef.current = "";

                    try {
                        recognition.stop();
                    } catch (error) {
                        console.debug("Recognition already stopped:", error);
                    }

                    handleSendMessages(transcript);

                }, 1100);

            }

            const preview =
                `${voiceTranscriptRef.current} ${interimChunk}`
                    .replace(/\s+/g, " ")
                    .trim();

            if (preview) {
                setValue(preview);
            }

        };

        recognition.onerror = (event) => {

            console.error("VOICE INPUT ERROR:", event.error);

            setIsListening(false);

            if (event.error === "network") {

                voiceModeRef.current = false;
                setVoiceMode(false);

                alert(
                    "The browser speech-recognition service could not connect. Voice conversation has been stopped."
                );

            } else if (
                event.error === "not-allowed" ||
                event.error === "service-not-allowed"
            ) {

                voiceModeRef.current = false;
                setVoiceMode(false);

                alert(
                    "Please allow microphone and speech-recognition access."
                );

            } else if (event.error === "audio-capture") {

                voiceModeRef.current = false;
                setVoiceMode(false);

                alert(
                    "No microphone was detected. Check your microphone settings."
                );

            } else if (
                event.error !== "no-speech" &&
                event.error !== "aborted"
            ) {

                console.error(
                    "Unhandled speech-recognition error:",
                    event.error
                );

            }

        };

        recognition.onend = () => {

            setIsListening(false);

            if (recognitionRef.current === recognition) {
                recognitionRef.current = null;
            }

            console.log("VOICE INPUT ENDED");

        };

        try {

            recognition.start();

        } catch (error) {

            console.error("VOICE START ERROR:", error);

            setIsListening(false);

            if (recognitionRef.current === recognition) {
                recognitionRef.current = null;
            }

        }

    };


    // =========================================
    // VOICE MODE TOGGLE
    // =========================================

    const handleVoiceInput = () => {

        if (voiceModeRef.current) {

            voiceModeRef.current = false;
            setVoiceMode(false);

            if (voiceDebounceRef.current) {
                clearTimeout(voiceDebounceRef.current);
                voiceDebounceRef.current = null;
            }

            if (recognitionRef.current) {

                try {
                    recognitionRef.current.stop();
                } catch (error) {
                    console.debug("Recognition stop:", error);
                }

                recognitionRef.current = null;

            }

            setIsListening(false);

            console.log("VOICE CONVERSATION: STOPPED");

            return;

        }

        const SpeechRecognition =
            window.SpeechRecognition ||
            window.webkitSpeechRecognition;

        if (!SpeechRecognition) {

            alert(
                "Voice recognition is not supported in this browser. Please use the latest Google Chrome or Microsoft Edge."
            );

            return;

        }

        voiceModeRef.current = true;
        setVoiceMode(true);

        setValue("");
        voiceTranscriptRef.current = "";

        startVoiceRecognition();

    };


    // =========================================
    // AVAILABLE AGENTS
    // =========================================

    const agents = [
        { id: "auto", icon: Zap, label: "Auto" },
        { id: "chat", icon: MessageSquare, label: "Chat" },
        { id: "search", icon: Globe, label: "Search" },
        { id: "coding", icon: Code2, label: "Coding" },
        { id: "image", icon: ImageIcon, label: "Image" },
        { id: "vision", icon: ImageIcon, label: "Vision" },
        { id: "imageAnalyzer", icon: ScanSearch, label: "Image Analyzer" },
        { id: "pdf", icon: FileText, label: "PDF Generator" },
        { id: "pdfRAG", icon: FileSearch, label: "PDF RAG" },
        { id: "ppt", icon: Presentation, label: "PPT" }
    ];


    // =========================================
    // EXTRACT BACKEND ERROR
    // =========================================

    const extractErrorMessage = async (error) => {

        if (error.response?.data instanceof Blob) {

            try {

                const errorText =
                    await error.response.data.text();

                const errorData = JSON.parse(errorText);

                return (
                    errorData.error ||
                    errorData.message ||
                    "Server returned an error."
                );

            } catch {

                return "Unable to process the server response.";

            }

        }

        return (
            error.response?.data?.error ||
            error.response?.data?.message ||
            error.message ||
            "Something went wrong."
        );

    };


    // =========================================
    // PDF GENERATION
    // =========================================

    const generateAndDownloadPdf = async (prompt) => {

        try {

            console.log("PDF GENERATION STARTED");

            const response = await axios.post(
                `${API_URL}/api/pdf/generate`,
                {
                    prompt,
                    pages: 10
                },
                {
                    responseType: "blob",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    timeout: 180000
                }
            );

            const pdfBlob = response.data;

            if (!pdfBlob || pdfBlob.size === 0) {
                throw new Error("The server returned an empty PDF.");
            }

            const header =
                await pdfBlob.slice(0, 5).text();

            if (header !== "%PDF-") {

                const errorText = await pdfBlob.text();

                let errorData = {};

                try {
                    errorData = JSON.parse(errorText);
                } catch {
                    errorData.message = errorText;
                }

                throw new Error(
                    errorData.error ||
                    errorData.message ||
                    "Invalid PDF received from backend."
                );

            }

            const pdfUrl =
                window.URL.createObjectURL(pdfBlob);

            console.log("PDF GENERATED SUCCESSFULLY");

            return {
                pdfUrl,
                filename: "NexoraAI_Document.pdf"
            };

        } catch (error) {

            console.error("PDF GENERATION ERROR:", error);

            throw new Error(
                await extractErrorMessage(error)
            );

        }

    };


    // =========================================
    // DOWNLOAD FILE
    // =========================================

    const downloadFile = (url, filename) => {

        if (!url) {
            throw new Error("Download URL is missing.");
        }

        const link = document.createElement("a");

        link.href = url;
        link.download = filename || "NexoraAI_Download";

        document.body.appendChild(link);

        link.click();

        document.body.removeChild(link);

    };


    const downloadPdf = (pdfUrl, filename) => {
        downloadFile(pdfUrl, filename);
    };


    // =========================================
    // PPT GENERATION
    // =========================================

    const generateAndDownloadPpt = async (pptData) => {

        try {

            console.log("PPT GENERATION STARTED");

            if (
                !pptData ||
                !Array.isArray(pptData.slides) ||
                pptData.slides.length !== 6
            ) {

                throw new Error(
                    "Invalid PPT data received from AI."
                );

            }

            const response = await axios.post(
                `${API_URL}/api/ppt/generate`,
                {
                    pptData
                },
                {
                    responseType: "blob",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    timeout: 180000
                }
            );

            const pptBlob = response.data;

            if (!pptBlob || pptBlob.size === 0) {
                throw new Error("The server returned an empty PPT file.");
            }

            const signature =
                await pptBlob.slice(0, 2).text();

            if (signature !== "PK") {

                const errorText = await pptBlob.text();

                let errorData = {};

                try {
                    errorData = JSON.parse(errorText);
                } catch {
                    errorData.message = errorText;
                }

                throw new Error(
                    errorData.message ||
                    errorData.error ||
                    "Invalid PowerPoint file received from backend."
                );

            }

            const pptUrl =
                window.URL.createObjectURL(pptBlob);

            const safeTitle =
                (pptData.title || "NexoraAI_Presentation")
                    .replace(/[<>:"/\\|?*]/g, "")
                    .trim()
                    .replace(/\s+/g, "_");

            const filename =
                `${safeTitle || "NexoraAI_Presentation"}.pptx`;

            console.log("PPT GENERATED SUCCESSFULLY:", filename);

            return {
                pptUrl,
                filename
            };

        } catch (error) {

            console.error("PPT GENERATION ERROR:", error);

            throw new Error(
                await extractErrorMessage(error)
            );

        }

    };


    // =========================================
    // GET OR CREATE CONVERSATION
    // =========================================

    const getOrCreateConversation = async () => {

        let conversation = selectedConversation;

        if (!conversation?._id) {

            const conv = await createConversation();

            if (!conv?._id) {
                throw new Error("Conversation creation failed.");
            }

            dispatch(setSelectedConversation(conv));
            dispatch(addConversation(conv));

            conversation = conv;

        }

        return conversation;

    };


    // =========================================
    // FILE HANDLING
    // =========================================

    const handleFileChange = (event) => {

        const file = event.target.files?.[0];

        if (!file) return;

        const isPdf =
            file.type === "application/pdf";

        const isImage =
            file.type.startsWith("image/");

        if (!isPdf && !isImage) {

            dispatch(addMessages({
                role: "assistant",
                content: "Please upload a valid PDF or image file."
            }));

            event.target.value = "";

            return;

        }

        setSelectedFile(file);

        console.log("FILE SELECTED:", {
            name: file.name,
            type: file.type,
            size: file.size
        });

    };


    const removeSelectedFile = () => {

        setSelectedFile(null);

        if (fileRef.current) {
            fileRef.current.value = "";
        }

    };


    // =========================================
    // HANDLE SEND MESSAGE
    // =========================================

    const handleSendMessages = async (voiceTranscript = null) => {

        const message =
            typeof voiceTranscript === "string"
                ? voiceTranscript.trim()
                : value.trim();

        if ((!message && !selectedFile) || loading) return;

        // Stop recording before sending.

        if (recognitionRef.current) {

            try {
                recognitionRef.current.stop();
            } catch (error) {
                console.debug(
                    "Speech recognition already stopped:",
                    error
                );
            }

            recognitionRef.current = null;
            setIsListening(false);

        }

        stopSpeaking();

        setLoading(true);

        try {

            // STEP 1: CREATE OR GET CONVERSATION

            const conversation =
                await getOrCreateConversation();


            // STEP 2: UPDATE CONVERSATION TITLE

            if (
                conversation.title === "New Chat" &&
                message
            ) {

                await updateConversation({
                    id: conversation._id,
                    title: message
                });

                dispatch(setConvTitle({
                    conversationId: conversation._id,
                    title: message
                }));

            }


            // STEP 3: ADD USER MESSAGE

            dispatch(addMessages({
                role: "user",
                content: message || `Uploaded file: ${selectedFile.name}`,
                fileName: selectedFile?.name || null
            }));

            setValue("");


            // =====================================
            // STEP 4: MANUAL PDF GENERATION
            // =====================================

            if (selectedAgent === "pdf") {

                dispatch(addMessages({
                    role: "assistant",
                    content: "Generating your PDF document. Please wait..."
                }));

                const result =
                    await generateAndDownloadPdf(message);

                downloadPdf(
                    result.pdfUrl,
                    result.filename
                );

                const successMessage =
                    "Your PDF has been generated successfully!";

                dispatch(addMessages({
                    role: "assistant",
                    content: successMessage,
                    pdfUrl: result.pdfUrl,
                    filename: result.filename
                }));

                if (voiceModeRef.current) {
                    speakResponse(successMessage);
                }

                return;

            }


            // =====================================
            // STEP 5: BUILD FORMDATA
            // =====================================

            const formData = new FormData();

            formData.append("prompt", message);

            formData.append(
                "conversationId",
                conversation._id
            );

            formData.append("agent", selectedAgent);

            if (selectedFile) {
                formData.append("file", selectedFile);
            }


            console.log("SENDING AGENT REQUEST:", {
                prompt: message,
                conversationId: conversation._id,
                agent: selectedAgent,
                file: selectedFile?.name || "No file"
            });


            // =====================================
            // STEP 6: SEND REQUEST
            // =====================================

            const data =
                await sendMessages(formData);

            console.log("AGENT RESPONSE:", data);


            setSelectedFile(null);

            if (fileRef.current) {
                fileRef.current.value = "";
            }


            // =====================================
            // STEP 7: EXTRACT AI RESPONSE
            // =====================================

            const aiResponse =
                typeof data === "string"
                    ? data
                    : (
                        (typeof data?.aiResponse === "string" &&
                            data.aiResponse.trim()) ||

                        (typeof data?.answer === "string" &&
                            data.answer.trim()) ||

                        (typeof data?.response === "string" &&
                            data.response.trim()) ||

                        ""
                    );


            // =====================================
            // STEP 8: UPDATE ARTIFACTS
            // =====================================

            const artifacts =
                Array.isArray(data?.artifacts)
                    ? data.artifacts
                    : [];

            dispatch(setArtifacts(artifacts));


            // =====================================
            // STEP 8.1: AUTO PDF GENERATION
            // =====================================

            const backendSelectedAgent =
                data?.selectedAgent ||
                (
                    data?.agent !== "auto"
                        ? data?.agent
                        : null
                );

            const isPdfRequest =
                data?.intent === "generate_pdf" ||
                backendSelectedAgent === "pdf";

            if (isPdfRequest) {

                console.log("PDF GENERATION DETECTED:", {
                    requestedAgent: selectedAgent,
                    executedAgent: backendSelectedAgent,
                    routingMode: data?.routingMode,
                    intent: data?.intent
                });

                dispatch(addMessages({
                    role: "assistant",
                    content: "Generating your PDF document. Please wait..."
                }));

                const result =
                    await generateAndDownloadPdf(message || aiResponse);

                downloadPdf(
                    result.pdfUrl,
                    result.filename
                );

                const successMessage =
                    "Your PDF has been generated successfully!";

                dispatch(addMessages({
                    role: "assistant",
                    content: successMessage,
                    pdfUrl: result.pdfUrl,
                    filename: result.filename
                }));

                if (voiceModeRef.current) {
                    speakResponse(successMessage);
                }

                return;

            }


            // =====================================
            // STEP 9: PPT GENERATION
            // =====================================

            if (data?.pptData) {

                dispatch(addMessages({
                    role: "assistant",
                    content: "Your presentation is ready! Generating your PowerPoint file..."
                }));

                const result =
                    await generateAndDownloadPpt(data.pptData);

                // Automatically download the generated PPT.

                downloadFile(
                    result.pptUrl,
                    result.filename
                );

                const successMessage =
                    `Your presentation "${data.pptData.title}" has been generated successfully!`;

                dispatch(addMessages({
                    role: "assistant",
                    content: successMessage,
                    pptUrl: result.pptUrl,
                    pptFilename: result.filename,
                    pptData: data.pptData
                }));

                if (voiceModeRef.current) {
                    speakResponse(successMessage);
                }

                return;

            }


            // =====================================
            // STEP 10: IMAGE RESPONSE
            // =====================================

            const images =
                Array.isArray(data?.images)
                    ? data.images
                    : [];

            const imageGenerated =
                data?.imageGenerated === true;

            if (imageGenerated || images.length > 0) {

                console.log(
                    "IMAGE RESPONSE RECEIVED:",
                    images
                );

                const imageMessage =
                    aiResponse ||
                    "Image processing completed successfully!";

                dispatch(addMessages({
                    role: "assistant",
                    content: imageMessage,
                    images,
                    imageGenerated
                }));

                if (voiceModeRef.current) {
                    speakResponse(imageMessage);
                }

                return;

            }


            // =====================================
            // STEP 11: IMAGE ANALYSIS
            // =====================================

            if (data?.imageAnalyzed === true) {

                const analysis =
                    data.imageAnalysis ||
                    aiResponse ||
                    "Image analysis completed.";

                dispatch(addMessages({
                    role: "assistant",
                    content: analysis
                }));

                if (voiceModeRef.current) {
                    speakResponse(analysis);
                }

                return;

            }


            // =====================================
            // STEP 12: NORMAL AI RESPONSE
            // =====================================

            if (aiResponse.trim()) {

                dispatch(addMessages({
                    role: "assistant",
                    content: aiResponse,
                    artifacts
                }));

                if (voiceModeRef.current) {
                    speakResponse(aiResponse);
                }

            } else {

                console.error(
                    "INVALID AI RESPONSE:",
                    data
                );

                throw new Error(
                    data?.message ||
                    data?.error ||
                    "Invalid AI response received from backend."
                );

            }


        } catch (error) {

            console.error("MESSAGE ERROR:", error);

            const errorMessage =
                await extractErrorMessage(error);

            const visibleError =
                errorMessage ||
                "Something went wrong. Please try again.";

            dispatch(addMessages({
                role: "assistant",
                content: visibleError
            }));

            if (voiceModeRef.current) {
                speakResponse(visibleError);
            }

        } finally {

            setLoading(false);

        }

    };


    // =========================================
    // INPUT STATE
    // =========================================

    const isEmpty =
        !value.trim() && !selectedFile;


    // =========================================
    // UI
    // =========================================

    return (

        <div className="w-full overflow-hidden px-3 md:px-5 py-4 border-t border-white/[0.06] bg-[#0d0f14]">

            <div className="flex flex-col gap-3 bg-white/[0.03] border border-white/[0.07] rounded-2xl px-4 pt-3 pb-3">


                {/* AGENT SELECTION */}

                <div className="flex w-full gap-2 pr-2 flex-wrap">

                    {agents.map((agent) => {

                        const isActive =
                            selectedAgent === agent.id;

                        const Icon = agent.icon;

                        return (

                            <button
                                type="button"
                                key={agent.id}
                                onClick={() => setSelectedAgent(agent.id)}
                                disabled={loading}
                                className={`
                                    flex-shrink-0 cursor-pointer inline-flex items-center gap-1.5
                                    px-3 py-2 rounded-full text-xs font-medium border
                                    transition-all duration-200

                                    ${
                                        isActive
                                            ? "bg-gradient-to-r from-indigo-500 to-violet-600 text-white border-transparent shadow-[0_1px_8px_rgba(99,102,241,0.35)]"
                                            : "bg-white/[0.03] text-slate-400 border-white/[0.06] hover:bg-white/[0.07]"
                                    }

                                    ${loading ? "opacity-50 cursor-not-allowed" : ""}
                                `}
                            >

                                <Icon
                                    size={14}
                                    className={
                                        isActive
                                            ? "text-white"
                                            : "text-slate-500"
                                    }
                                />

                                {agent.label}

                            </button>

                        );

                    })}

                </div>


                {/* SELECTED FILE PREVIEW */}

                {selectedFile && (

                    <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20">

                        <div className="flex items-center gap-2 min-w-0">

                            {selectedFile.type === "application/pdf" ? (

                                <FileText
                                    size={17}
                                    className="text-indigo-400 flex-shrink-0"
                                />

                            ) : (

                                <ImageIcon
                                    size={17}
                                    className="text-indigo-400 flex-shrink-0"
                                />

                            )}

                            <div className="min-w-0">

                                <p className="text-xs text-slate-200 truncate">
                                    {selectedFile.name}
                                </p>

                                <p className="text-[10px] text-slate-500">
                                    {(selectedFile.size / 1024).toFixed(1)} KB
                                </p>

                            </div>

                        </div>

                        <button
                            type="button"
                            onClick={removeSelectedFile}
                            disabled={loading}
                            className="text-slate-400 hover:text-red-400 transition"
                            title="Remove file"
                        >
                            <X size={16} />
                        </button>

                    </div>

                )}


                {/* MESSAGE INPUT */}

                <textarea

                    placeholder={
                        selectedAgent === "pdf"
                            ? "Describe the PDF document you want to generate..."
                            : selectedAgent === "pdfRAG"
                                ? "Ask questions about your uploaded PDF..."
                                : selectedAgent === "ppt"
                                    ? "Describe the PowerPoint presentation you want..."
                                    : selectedAgent === "image"
                                        ? "Describe the image you want to generate..."
                                        : selectedAgent === "vision"
                                            ? "Ask a question about your uploaded image..."
                                            : selectedAgent === "imageAnalyzer"
                                                ? "Describe what you want to analyze in detail..."
                                                : "Ask anything..."
                    }

                    onChange={(e) => setValue(e.target.value)}

                    value={value}

                    rows={1}

                    disabled={loading}

                    onKeyDown={(e) => {

                        if (
                            e.key === "Enter" &&
                            !e.shiftKey
                        ) {

                            e.preventDefault();

                            handleSendMessages();

                        }

                    }}

                    className="w-full bg-transparent outline-none resize-none text-[14px] text-slate-200 placeholder:text-slate-600 leading-relaxed"

                />


                {/* BOTTOM CONTROLS */}

                <div className="flex items-center justify-between">

                    <div className="flex items-center gap-3">


                        {/* FILE INPUT */}

                        <input
                            type="file"
                            accept=".pdf,image/*"
                            hidden
                            ref={fileRef}
                            onChange={handleFileChange}
                        />


                        {/* ATTACH FILE */}

                        <button
                            type="button"
                            disabled={loading}
                            className="text-slate-500 hover:text-white transition"
                            title="Attach PDF or image"
                            onClick={() => fileRef.current?.click()}
                        >
                            <Paperclip size={17} />
                        </button>


                        {/* MICROPHONE */}

                        <button
                            type="button"
                            onClick={handleVoiceInput}
                            className={`transition ${
                                voiceMode
                                    ? "text-red-400 animate-pulse"
                                    : "text-slate-500 hover:text-white"
                            }`}
                            title={
                                voiceMode
                                    ? "Stop voice conversation"
                                    : "Start hands-free voice conversation"
                            }
                        >

                            <Mic size={18} />

                        </button>


                        {/* SPEECH OUTPUT CONTROL */}

                        <button
                            type="button"
                            onClick={
                                isSpeaking
                                    ? stopSpeaking
                                    : undefined
                            }
                            disabled={!isSpeaking}
                            className={`transition ${
                                isSpeaking
                                    ? "text-indigo-400 hover:text-indigo-300"
                                    : "text-slate-700 cursor-not-allowed"
                            }`}
                            title={
                                isSpeaking
                                    ? "Stop AI voice"
                                    : "AI voice is inactive"
                            }
                        >

                            {isSpeaking ? (
                                <Volume2 size={18} />
                            ) : (
                                <VolumeX size={18} />
                            )}

                        </button>

                    </div>


                    {/* SEND BUTTON */}

                    <button

                        type="button"

                        disabled={isEmpty || loading}

                        onClick={() => handleSendMessages()}

                        className={`
                            flex items-center justify-center
                            w-9 h-9 rounded-lg text-white
                            transition-all duration-200

                            ${
                                isEmpty || loading
                                    ? "bg-white/[0.05] text-slate-600 cursor-not-allowed"
                                    : "bg-gradient-to-br from-indigo-500 to-violet-700 hover:opacity-90 cursor-pointer"
                            }
                        `}

                    >

                        {loading ? (

                            <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />

                        ) : (

                            <Send size={15} />

                        )}

                    </button>

                </div>

            </div>

        </div>

    );

};


export default ChatInput;
