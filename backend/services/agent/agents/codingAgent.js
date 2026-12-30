import { getModel } from "../config/llmModels.js";

// Supported programming languages and file extensions
const languageExtensions = {
    c: "c",
    cpp: "cpp",
    "c++": "cpp",
    java: "java",
    python: "py",
    javascript: "js",
    typescript: "ts",
    go: "go",
    rust: "rs",
    csharp: "cs",
    php: "php",
    ruby: "rb",
    kotlin: "kt",
    swift: "swift",
    sql: "sql"
};

// Detect programming language from user prompt
const detectLanguage = (prompt = "") => {
    const text = prompt.toLowerCase();

    const patterns = [
        { regex: /\bc\+\+|cpp\b/, language: "cpp" },
        { regex: /\bc\b/, language: "c" },
        { regex: /\bjava\b/, language: "java" },
        { regex: /\bpython\b|\bpy\b/, language: "python" },
        { regex: /\bjavascript\b|\bjs\b/, language: "javascript" },
        { regex: /\btypescript\b|\bts\b/, language: "typescript" },
        { regex: /\bgolang\b|\bgo language\b/, language: "go" },
        { regex: /\brust\b/, language: "rust" },
        { regex: /\bc#|csharp\b/, language: "csharp" },
        { regex: /\bphp\b/, language: "php" },
        { regex: /\bruby\b/, language: "ruby" },
        { regex: /\bkotlin\b/, language: "kotlin" },
        { regex: /\bswift\b/, language: "swift" },
        { regex: /\bsql\b/, language: "sql" }
    ];

    for (const item of patterns) {
        if (item.regex.test(text)) {
            return item.language;
        }
    }

    return null;
};

// Generate safe filename
const generateFileName = (language, intent) => {
    const extension = languageExtensions[language] || "txt";

    if (language === "java") {
        return "Main.java";
    }

    return intent === "CODE_GENERATION"
        ? `main.${extension}`
        : `solution.${extension}`;
};

// Parse JSON returned by LLM
const parseModelJSON = (content) => {
    const cleaned = String(content)
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();

    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");

    if (start === -1 || end === -1) {
        throw new Error("Valid JSON object not found");
    }

    return JSON.parse(cleaned.substring(start, end + 1));
};

export const codingAgent = async (state) => {
    try {
        const prompt = String(state.prompt || "").trim();

        if (!prompt) {
            throw new Error("Please provide a programming question.");
        }

        // STEP 1: Intent classification
        const router = await getModel("router");

        const intentRes = await router.invoke(`
You are an expert programming request classifier.

Classify the user's request into exactly ONE category:

CODE_GENERATION
CODE_REVIEW
CODE_EXPLANATION
DEBUGGING
OPTIMIZATION
CONVERSATION
DOCUMENTATION

Return ONLY the category.

User Request:
${prompt}
`);

        const allowedIntents = [
            "CODE_GENERATION",
            "CODE_REVIEW",
            "CODE_EXPLANATION",
            "DEBUGGING",
            "OPTIMIZATION",
            "CONVERSATION",
            "DOCUMENTATION"
        ];

        let intent = String(intentRes.content)
            .trim()
            .toUpperCase()
            .replace(/[^A-Z_]/g, "");

        if (!allowedIntents.includes(intent)) {
            intent = "CODE_EXPLANATION";
        }

        console.log("Detected Intent:", intent);

        // STEP 2: Programming language detection
        let language = detectLanguage(prompt);

        // STEP 3: Get coding model
        const llm = await getModel("coding");

        // Conceptual requests do not need artifacts
        if (
            intent === "CONVERSATION" ||
            intent === "DOCUMENTATION" ||
            (
                intent === "CODE_EXPLANATION" &&
                !/\b(write|generate|implement|create|code|program|example)\b/i.test(prompt)
            )
        ) {
            const response = await llm.invoke(`
You are NexoraAI, an expert programming mentor.

Answer the user's programming or conceptual question clearly.

Use examples where helpful.
Explain concepts in simple language.
Do not generate unnecessary full projects.

User Request:
${prompt}
`);

            return {
                ...state,
                intent,
                language,
                aiResponse: response.content,
                artifacts: []
            };
        }

        // STEP 4: Ask LLM to generate structured coding response
        const generationPrompt = `
You are NexoraAI, an expert software engineer,
competitive programmer and programming mentor.

USER REQUEST:
${prompt}

DETECTED INTENT:
${intent}

DETECTED LANGUAGE:
${language || "Not explicitly specified"}

SUPPORTED LANGUAGES:
C, C++, Java, Python, JavaScript, TypeScript,
Go, Rust, C#, PHP, Ruby, Kotlin, Swift, SQL.

INSTRUCTIONS:

1. Understand the actual programming problem.
2. Respect the programming language requested by the user.
3. If the language is missing, infer it from context.
4. Generate correct and complete code.
5. For DSA questions, provide an efficient solution.
6. Consider edge cases.
7. Explain the approach.
8. Include time and space complexity where relevant.
9. For debugging, identify the error and return corrected code.
10. For code review, preserve the user's intended approach when possible.
11. For optimization, explain what improved.
12. Never invent compiler output.
13. For project generation, return all required files.
14. Do not unnecessarily generate HTML projects for algorithmic questions.

Return ONLY valid JSON in this structure:

{
    "title": "Armstrong Number",
    "language": "cpp",
    "explanation": "Explanation of the solution",
    "files": [
        {
            "name": "main.cpp",
            "content": "Complete source code"
        }
    ]
}

IMPORTANT:

- For ordinary coding problems, generate ONE source file.
- For complete projects, generate MULTIPLE files.
- Use the correct file extension.
- For Java, use Main.java for standalone programs.
- Do not include Markdown code fences inside file content.
- Do not return empty files.
- Do not put explanations inside the source code unless comments are useful.
- The language field must contain a supported language identifier.
- Return valid JSON only.
`;

        const result = await llm.invoke(generationPrompt);

        const parsed = parseModelJSON(result.content);

        // STEP 5: Validate generated response
        if (!Array.isArray(parsed.files) || parsed.files.length === 0) {
            throw new Error("Generated response does not contain valid files.");
        }

        const validFiles = parsed.files
            .filter(file =>
                file &&
                typeof file.name === "string" &&
                typeof file.content === "string" &&
                file.content.trim().length > 0
            )
            .map(file => ({
                name: file.name,
                content: file.content
            }));

        if (validFiles.length === 0) {
            throw new Error("No valid source files were generated.");
        }

        language = parsed.language || language || "text";

        const isProject = validFiles.length > 1;

        // STEP 6: Create Artifact
        const codingArtifact = {
            id: Date.now(),
            type: isProject ? "project" : "code",
            title: parsed.title || "Generated Code",
            language,
            files: validFiles
        };

        console.log("Generated Coding Artifact:", codingArtifact);

        // STEP 7: Return response
        return {
            ...state,
            intent,
            language,
            aiResponse: parsed.explanation || "Code generated successfully.",
            artifacts: [codingArtifact]
        };

    } catch (error) {
        console.error("Coding Agent Error:", error);

        return {
            ...state,
            aiResponse: `Coding Agent Error: ${error.message}`,
            artifacts: []
        };
    }
};