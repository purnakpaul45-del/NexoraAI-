const API_URL = "https://api.onlinecompiler.io/api/run-code-sync/";

const COMPILERS = {
    c: "gcc-15",
    cpp: "g++-15",
    java: "openjdk-25",
    python: "python-3.14",
    javascript: "nodejs-24"
};

export const runCode = async (req, res) => {
    try {
        const { sourceCode, language, stdin = "" } = req.body;

        if (!sourceCode?.trim() || !language) {
            return res.status(400).json({
                success: false,
                message: "Source code and language are required."
            });
        }

        const normalizedLanguage = language.toLowerCase();
        const compiler = COMPILERS[normalizedLanguage];

        if (!compiler) {
            return res.status(400).json({
                success: false,
                message: `Unsupported language: ${language}`
            });
        }

        const apiKey = process.env.ONLINECOMPILER_API_KEY;

        if (!apiKey) {
            return res.status(500).json({
                success: false,
                message: "OnlineCompiler API key is missing."
            });
        }

        console.log(`Running ${language} using ${compiler}`);

        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                Authorization: apiKey,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                compiler,
                code: sourceCode,
                input: stdin
            }),
            signal: AbortSignal.timeout(45000)
        });

        const responseText = await response.text();

        let data;

        try {
            data = JSON.parse(responseText);
        } catch {
            throw new Error(
                `Invalid compiler response: ${responseText.slice(0, 300)}`
            );
        }

        if (!response.ok) {
            console.error("OnlineCompiler API Error:", data);

            return res.status(response.status).json({
                success: false,
                message: data.message || data.error || "Compiler API request failed.",
                details: data
            });
        }

        // IMPORTANT: Print the complete API response.
        console.log(
            "ONLINE COMPILER RESPONSE:",
            JSON.stringify(data, null, 2)
        );

        const exitCode = Number(data.exit_code);

        const isSuccessful =
            data.status === "success" && exitCode === 0;

        return res.status(200).json({
            success: isSuccessful,
            completed: true,
            output: data.output || "",
            error: data.error || "",
            status: data.status || "unknown",
            exitCode: data.exit_code,
            executionTime: data.time,
            memory: data.memory,
            truncated: data.truncated || false
        });

    } catch (error) {
        console.error("Compiler Error:", error);

        return res.status(500).json({
            success: false,
            completed: false,
            message: error.name === "TimeoutError"
                ? "Code execution timed out. Please try again."
                : error.message || "Code execution failed."
        });
    }
};