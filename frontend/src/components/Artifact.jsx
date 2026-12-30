import React, {
  useEffect,
  useMemo,
  useState
} from "react";

import Editor from "@monaco-editor/react";

import {
  Code2,
  Copy,
  Check,
  Eye,
  PanelRightClose,
  PanelRightOpen,
  FileCode2,
  FileText,
  Terminal,
  Play,
  Download,
  Loader2,
  Trash2
} from "lucide-react";

import { useSelector } from "react-redux";

import { motion, AnimatePresence } from "framer-motion";

const API_URL = import.meta.env.VITE_AGENT_API_URL || "http://localhost:8003";

const Artifact = () => {

  // =====================================
  // STATES
  // =====================================

  const [collapsed, setCollapsed] = useState(false);

  const [tab, setTab] = useState("code");

  const [copied, setCopied] = useState(false);

  const [selectedFile, setSelectedFile] = useState(0);

  const [editableFiles, setEditableFiles] = useState([]);

  const [terminalInput, setTerminalInput] = useState("");

  const [terminalOutput, setTerminalOutput] = useState("");

  const [terminalError, setTerminalError] = useState("");

  const [terminalStatus, setTerminalStatus] = useState("idle");

  const [executionTime, setExecutionTime] = useState(null);

  const [memory, setMemory] = useState(null);


  // =====================================
  // REDUX ARTIFACTS
  // =====================================

  const artifacts = useSelector(
    state => state.message?.artifacts || []
  );

  const currentArtifact = artifacts?.[0];

  const originalFiles = Array.isArray(currentArtifact?.files)
    ? currentArtifact.files
    : [];

  const artifactKey = currentArtifact?.id ?? currentArtifact?.title ?? null;


  // =====================================
  // FILE HELPERS
  // =====================================

  const getFileName = (file) => {

    return (
      file?.name ||
      file?.filename ||
      file?.fileName ||
      file?.path?.split("/").pop() ||
      file?.filePath?.split("/").pop() ||
      "Untitled"
    );

  };


  const getFileContent = (file) => {

    return (
      file?.content ??
      file?.code ??
      file?.text ??
      ""
    );

  };


  // =====================================
  // INITIALIZE FILES
  // =====================================

  useEffect(() => {

    setEditableFiles(
      originalFiles.map(file => ({
        ...file,
        name: getFileName(file),
        content: getFileContent(file)
      }))
    );

    setSelectedFile(0);

    setCopied(false);

    setTab("code");

    setTerminalInput("");

    setTerminalOutput("");

    setTerminalError("");

    setTerminalStatus("idle");

    setExecutionTime(null);

    setMemory(null);

  }, [artifactKey]);


  // =====================================
  // ACTIVE FILE
  // =====================================

  const files = editableFiles;

  const activeFile = files[selectedFile];

  const activeContent = activeFile?.content || "";


  // =====================================
  // LANGUAGE DETECTION
  // =====================================

  const getLanguage = (fileName = "") => {

    const extension = fileName
      .split(".")
      .pop()
      .toLowerCase();

    const languages = {

      c: "c",
      h: "c",

      cpp: "cpp",
      cc: "cpp",
      cxx: "cpp",
      hpp: "cpp",

      java: "java",

      py: "python",

      js: "javascript",
      jsx: "javascript",

      ts: "typescript",
      tsx: "typescript",

      html: "html",
      css: "css",

      json: "json",
      xml: "xml",
      sql: "sql",

      go: "go",
      rs: "rust",

      php: "php",
      rb: "ruby",

      cs: "csharp",
      kt: "kotlin",
      swift: "swift"

    };

    return languages[extension] || "plaintext";

  };


  const activeLanguage = activeFile
    ? getLanguage(getFileName(activeFile))
    : currentArtifact?.language || "javascript";


  // =====================================
  // JUDGE0 LANGUAGE MAPPING
  // =====================================

  const getJudge0Language = (language) => {

    const supportedLanguages = {

      c: "c",

      cpp: "cpp",

      java: "java",

      python: "python",

      javascript: "javascript"

    };

    return supportedLanguages[language] || null;

  };


  // =====================================
  // WEB PREVIEW DETECTION
  // =====================================

  const htmlFile = files.find(file =>
    getFileName(file).toLowerCase().endsWith(".html")
  );

  const cssFile = files.find(file =>
    getFileName(file).toLowerCase().endsWith(".css")
  );

  const jsFile = files.find(file =>
    getFileName(file).toLowerCase().endsWith(".js")
  );


  const hasWebPreview = Boolean(
    currentArtifact?.preview || htmlFile
  );


  // =====================================
  // HTML PREVIEW
  // =====================================

  const previewDoc = useMemo(() => {

    if (currentArtifact?.preview) {
      return currentArtifact.preview;
    }

    if (!htmlFile) {
      return "";
    }

    let html = getFileContent(htmlFile);

    const css = cssFile
      ? getFileContent(cssFile)
      : "";

    const js = jsFile
      ? getFileContent(jsFile)
      : "";

    if (css) {

      if (html.includes("</head>")) {

        html = html.replace(
          "</head>",
          `<style>${css}</style></head>`
        );

      } else {

        html = `<style>${css}</style>${html}`;

      }

    }

    if (js) {

      if (html.includes("</body>")) {

        html = html.replace(
          "</body>",
          `<script>${js}<\/script></body>`
        );

      } else {

        html += `<script>${js}<\/script>`;

      }

    }

    return html;

  }, [currentArtifact, htmlFile, cssFile, jsFile]);


  // =====================================
  // EDITOR CHANGE
  // =====================================

  const handleEditorChange = (value) => {

    setEditableFiles(previousFiles =>
      previousFiles.map((file, index) =>
        index === selectedFile
          ? {
              ...file,
              content: value || ""
            }
          : file
      )
    );

    setCopied(false);

  };


  // =====================================
  // COPY CODE
  // =====================================

  const handleCopy = async () => {

    if (!activeContent) return;

    try {

      await navigator.clipboard.writeText(activeContent);

      setCopied(true);

      setTimeout(() => setCopied(false), 2000);

    } catch (error) {

      console.error("Copy failed:", error);

    }

  };


  // =====================================
  // DOWNLOAD FILE
  // =====================================

  const handleDownload = () => {

    if (!activeFile) return;

    const blob = new Blob(
      [activeContent],
      { type: "text/plain;charset=utf-8" }
    );

    const url = URL.createObjectURL(blob);

    const anchor = document.createElement("a");

    anchor.href = url;

    anchor.download = getFileName(activeFile);

    anchor.click();

    URL.revokeObjectURL(url);

  };


  // =====================================
  // FILE ICON
  // =====================================

  const getFileIcon = (fileName) => {

    const extension = fileName
      .split(".")
      .pop()
      ?.toLowerCase();

    if (
      [
        "js",
        "jsx",
        "ts",
        "tsx",
        "cpp",
        "c",
        "java",
        "py",
        "html",
        "css"
      ].includes(extension)
    ) {

      return <FileCode2 size={15} />;

    }

    return <FileText size={15} />;

  };


  // =====================================
  // CLEAR TERMINAL
  // =====================================

  const clearTerminal = () => {

    setTerminalOutput("");

    setTerminalError("");

    setTerminalStatus("idle");

    setExecutionTime(null);

    setMemory(null);

  };


  // =====================================
  // RUN CODE WITH JUDGE0
  // =====================================

  const handleRunCode = async () => {

    if (!activeFile || !activeContent.trim()) {

      setTab("terminal");

      setTerminalError("Please enter some code before execution.");

      return;

    }

    const language = getJudge0Language(activeLanguage);

    if (!language) {

      setTab("terminal");

      setTerminalError(
        `Execution is not supported for ${activeLanguage}. Supported languages: C, C++, Java, Python and JavaScript.`
      );

      return;

    }

    try {

      setTab("terminal");

      setTerminalStatus("running");

      setTerminalOutput("Compiling and executing your program...\n");

      setTerminalError("");

      setExecutionTime(null);

      setMemory(null);


      const response = await fetch(
        `${API_URL}/api/compiler/run`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json"
          },

          body: JSON.stringify({

            sourceCode: activeContent,

            language,

            stdin: terminalInput

          }),

          signal: AbortSignal.timeout(35000)

        }
      );


      const data = await response.json();


      if (!response.ok) {

        throw new Error(
          data.message || "Code execution failed."
        );

      }


      // Execution still running

      if (!data.completed) {

        setTerminalOutput(
          data.message || "Your program is still executing."
        );

        setTerminalStatus("processing");

        return;

      }


      // Execution completed

      setTerminalOutput(
        data.output || ""
      );

      setTerminalError(
        data.compileOutput ||
        data.error ||
        data.message ||
        ""
      );

      setExecutionTime(data.executionTime);

      setMemory(data.memory);


      if (data.status === "Accepted") {

        setTerminalStatus("success");

      } else {

        setTerminalStatus("error");

      }

    } catch (error) {

      console.error("Code execution error:", error);

      setTerminalStatus("error");

      setTerminalError(
        error.name === "TimeoutError"
          ? "Request timed out. Please try again."
          : error.message || "Unable to execute code."
      );

      setTerminalOutput("");

    }

  };


  // =====================================
  // TOGGLE SIDEBAR
  // =====================================

  const handleToggle = () => {

    setCollapsed(previous => !previous);

  };


  // =====================================
  // EMPTY STATE
  // =====================================

  if (!currentArtifact) {

    return (

      <motion.aside

        initial={false}

        animate={{
          width: collapsed ? 48 : 280
        }}

        className="hidden lg:flex h-full shrink-0 flex-col border-l border-white/[0.06] bg-[#0d1117]"

      >

        <div className="h-14 px-3 flex items-center gap-3 border-b border-white/[0.06]">

          <button
            onClick={handleToggle}
            className="text-gray-400 hover:text-white"
          >

            {collapsed
              ? <PanelRightOpen size={18} />
              : <PanelRightClose size={18} />
            }

          </button>

          {!collapsed && (

            <span className="text-sm text-gray-300">
              Artifacts
            </span>

          )}

        </div>


        {!collapsed && (

          <div className="flex-1 flex flex-col items-center justify-center text-center px-5">

            <Code2
              size={32}
              className="text-gray-600 mb-3"
            />

            <p className="text-sm text-gray-400">
              No artifacts available
            </p>

            <p className="text-xs text-gray-600 mt-2">
              Ask NexoraAI to generate code.
            </p>

          </div>

        )}

      </motion.aside>

    );

  }


  // =====================================
  // MAIN UI
  // =====================================

  return (

    <motion.aside

      initial={false}

      animate={{
        width: collapsed ? 48 : 480
      }}

      transition={{
        duration: 0.3,
        ease: "easeInOut"
      }}

      className="hidden lg:flex h-full shrink-0 flex-col overflow-hidden border-l border-white/[0.06] bg-[#0d1117]"

      style={{
        minWidth: collapsed ? 48 : 280,
        flexShrink: 0
      }}

    >

      {/* HEADER */}

      <div className="h-14 px-3 border-b border-white/[0.06] flex items-center gap-3 shrink-0">

        <button
          type="button"
          onClick={handleToggle}
          className="text-gray-400 hover:text-white transition-colors"
        >

          {collapsed
            ? <PanelRightOpen size={18} />
            : <PanelRightClose size={18} />
          }

        </button>


        <AnimatePresence>

          {!collapsed && (

            <motion.div

              initial={{ opacity: 0, x: -10 }}

              animate={{ opacity: 1, x: 0 }}

              exit={{ opacity: 0, x: -10 }}

              className="flex items-center justify-between flex-1 min-w-0"

            >

              <div className="flex items-center gap-2 min-w-0">

                <Code2
                  size={17}
                  className="text-indigo-400 shrink-0"
                />

                <span className="text-sm font-medium text-gray-200 truncate">

                  {currentArtifact.title || "Coding Workspace"}

                </span>

              </div>


              <div className="flex items-center gap-3">

                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={!activeFile}
                  title="Download file"
                  className="text-gray-400 hover:text-white disabled:opacity-30"
                >

                  <Download size={15} />

                </button>


                <button
                  type="button"
                  onClick={handleCopy}
                  disabled={!activeContent}
                  title="Copy code"
                  className="text-gray-400 hover:text-white disabled:opacity-30"
                >

                  {copied
                    ? <Check size={16} className="text-green-400" />
                    : <Copy size={16} />
                  }

                </button>

              </div>

            </motion.div>

          )}

        </AnimatePresence>

      </div>


      {!collapsed && (

        <>

          {/* TABS */}

          <div className="flex items-center gap-5 px-4 h-12 border-b border-white/[0.06] shrink-0">

            <button
              onClick={() => setTab("code")}
              className={`flex items-center gap-2 text-sm h-12 ${
                tab === "code"
                  ? "text-indigo-400 border-b-2 border-indigo-400"
                  : "text-gray-500 hover:text-gray-300"
              }`}
            >

              <Code2 size={15} />
              Code

            </button>


            {hasWebPreview && (

              <button
                onClick={() => setTab("preview")}
                className={`flex items-center gap-2 text-sm h-12 ${
                  tab === "preview"
                    ? "text-indigo-400 border-b-2 border-indigo-400"
                    : "text-gray-500 hover:text-gray-300"
                }`}
              >

                <Eye size={15} />
                Preview

              </button>

            )}


            <button
              onClick={() => setTab("terminal")}
              className={`flex items-center gap-2 text-sm h-12 ${
                tab === "terminal"
                  ? "text-indigo-400 border-b-2 border-indigo-400"
                  : "text-gray-500 hover:text-gray-300"
              }`}
            >

              <Terminal size={15} />
              Terminal

            </button>

          </div>


          {/* CODE TAB */}

          {tab === "code" && (

            <div className="flex flex-1 min-h-0 flex-col">


              {/* FILE EXPLORER */}

              {files.length > 0 && (

                <div className="border-b border-white/[0.06] p-3 shrink-0">

                  <p className="text-[10px] uppercase tracking-wider text-gray-500 font-semibold mb-3">
                    Explorer
                  </p>

                  <div className="flex flex-col gap-1 max-h-36 overflow-y-auto">

                    {files.map((file, index) => {

                      const fileName = getFileName(file);

                      return (

                        <button

                          key={`${fileName}-${index}`}

                          type="button"

                          onClick={() => {

                            setSelectedFile(index);

                            setCopied(false);

                          }}

                          className={`flex items-center gap-2 px-3 py-2 rounded-md text-xs text-left ${
                            selectedFile === index
                              ? "bg-indigo-500/15 text-indigo-300"
                              : "text-gray-400 hover:bg-white/[0.05]"
                          }`}

                        >

                          {getFileIcon(fileName)}

                          <span className="truncate">
                            {fileName}
                          </span>

                        </button>

                      );

                    })}

                  </div>

                </div>

              )}


              {/* EDITOR HEADER */}

              <div className="flex items-center justify-between px-4 py-3 bg-[#111820] border-b border-white/[0.06] shrink-0">

                <span className="text-xs text-gray-300">
                  {activeFile
                    ? getFileName(activeFile)
                    : "No file selected"
                  }
                </span>

                <span className="text-[10px] uppercase text-indigo-400">
                  {activeLanguage}
                </span>

              </div>


              {/* MONACO EDITOR */}

              <div className="flex-1 min-h-0">

                {activeFile ? (

                  <Editor

                    height="100%"

                    language={activeLanguage}

                    theme="vs-dark"

                    value={activeContent}

                    onChange={handleEditorChange}

                    options={{

                      minimap: {
                        enabled: false
                      },

                      fontSize: 13,

                      automaticLayout: true,

                      scrollBeyondLastLine: false,

                      wordWrap: "on",

                      padding: {
                        top: 16
                      },

                      smoothScrolling: true,

                      cursorBlinking: "smooth",

                      formatOnPaste: true,

                      formatOnType: true,

                      suggestOnTriggerCharacters: true

                    }}

                  />

                ) : (

                  <div className="h-full flex items-center justify-center text-gray-500 text-sm">
                    No source files available.
                  </div>

                )}

              </div>


              {/* EDITOR FOOTER */}

              <div className="h-12 px-3 border-t border-white/[0.06] flex items-center justify-between shrink-0">

                <span className="text-[10px] text-gray-500">
                  {activeLanguage.toUpperCase()} Editor
                </span>

                <button

                  type="button"

                  onClick={handleRunCode}

                  disabled={!activeFile || terminalStatus === "running"}

                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs disabled:opacity-40"

                >

                  {terminalStatus === "running"
                    ? <Loader2 size={13} className="animate-spin" />
                    : <Play size={13} />
                  }

                  Run Code

                </button>

              </div>

            </div>

          )}


          {/* PREVIEW TAB */}

          {tab === "preview" && (

            <div className="flex-1 min-h-0 p-3">

              {previewDoc ? (

                <iframe

                  title="Artifact Preview"

                  srcDoc={previewDoc}

                  className="w-full h-full rounded-lg bg-white"

                  sandbox="allow-scripts"

                />

              ) : (

                <div className="h-full flex items-center justify-center text-gray-500 text-sm">
                  Preview not available.
                </div>

              )}

            </div>

          )}


          {/* TERMINAL TAB */}

          {tab === "terminal" && (

            <div className="flex-1 min-h-0 flex flex-col p-4">


              {/* TERMINAL HEADER */}

              <div className="flex items-center justify-between mb-4">

                <div className="flex items-center gap-2">

                  <Terminal
                    size={16}
                    className="text-indigo-400"
                  />

                  <span className="text-sm text-gray-300">
                    Output Terminal
                  </span>

                </div>


                <button
                  type="button"
                  onClick={clearTerminal}
                  title="Clear terminal"
                  className="text-gray-500 hover:text-white"
                >

                  <Trash2 size={15} />

                </button>

              </div>


              {/* STANDARD INPUT */}

              <div className="mb-4">

                <label className="text-xs text-gray-400 block mb-2">
                  Standard Input (stdin)
                </label>

                <textarea

                  value={terminalInput}

                  onChange={(e) => setTerminalInput(e.target.value)}

                  placeholder="Enter program input here..."

                  className="w-full h-24 resize-none bg-[#080b10] border border-white/[0.08] rounded-lg p-3 text-xs text-gray-200 outline-none focus:border-indigo-500/50"

                />

              </div>


              {/* OUTPUT */}

              <div className="flex-1 min-h-0 bg-[#080b10] border border-white/[0.08] rounded-lg p-3 overflow-auto">

                <div className="text-xs text-gray-500 mb-3">
                  $ NexoraAI / Terminal
                </div>


                {terminalStatus === "running" && (

                  <div className="flex items-center gap-2 text-xs text-yellow-400 mb-3">

                    <Loader2 size={13} className="animate-spin" />

                    Compiling and executing...

                  </div>

                )}


                {terminalOutput && (

                  <pre className="text-xs text-green-400 whitespace-pre-wrap font-mono">
                    {terminalOutput}
                  </pre>

                )}


                {terminalError && (

                  <pre className="text-xs text-red-400 whitespace-pre-wrap font-mono mt-2">
                    {terminalError}
                  </pre>

                )}


                {terminalStatus === "success" && (

                  <p className="text-xs text-green-400 mt-3">
                    ✓ Execution completed successfully.
                  </p>

                )}


                {terminalStatus === "error" && !terminalError && (

                  <p className="text-xs text-red-400 mt-3">
                    Program execution failed.
                  </p>

                )}


                {terminalStatus === "idle" &&
                  !terminalOutput &&
                  !terminalError && (

                  <p className="text-xs text-gray-600">
                    Program output will appear here after execution.
                  </p>

                )}

              </div>


              {/* EXECUTION DETAILS */}

              {(executionTime !== null || memory !== null) && (

                <div className="flex gap-4 mt-3 text-[10px] text-gray-500">

                  {executionTime !== null && (
                    <span>
                      Time: {executionTime}s
                    </span>
                  )}

                  {memory !== null && (
                    <span>
                      Memory: {memory} KB
                    </span>
                  )}

                </div>

              )}


              {/* TERMINAL FOOTER */}

              <div className="flex items-center justify-between mt-3">

                <span className={`text-[10px] ${
                  terminalStatus === "success"
                    ? "text-green-400"
                    : terminalStatus === "error"
                      ? "text-red-400"
                      : "text-gray-500"
                }`}>

                  {terminalStatus === "running"
                    ? "Running..."
                    : terminalStatus === "processing"
                      ? "Still processing"
                      : terminalStatus === "success"
                        ? "Accepted"
                        : terminalStatus === "error"
                          ? "Execution failed"
                          : "Ready"
                  }

                </span>


                <button

                  type="button"

                  onClick={handleRunCode}

                  disabled={!activeFile || terminalStatus === "running"}

                  className="flex items-center gap-2 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs disabled:opacity-40"

                >

                  {terminalStatus === "running"
                    ? <Loader2 size={13} className="animate-spin" />
                    : <Play size={13} />
                  }

                  Run Code

                </button>

              </div>

            </div>

          )}

        </>

      )}


      {/* COLLAPSED SIDEBAR */}

      {collapsed && (

        <div className="flex justify-center pt-5">

          <Code2
            size={18}
            className="text-indigo-400"
          />

        </div>

      )}

    </motion.aside>

  );

};

export default Artifact;