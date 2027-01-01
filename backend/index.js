import express from "express";
import dotenv from "dotenv";
import { AIMessage, HumanMessage, SystemMessage } from "@langchain/core/messages";
import graph, { tools } from "./graph.js";
import authRoutes from "./routes/auth.js";
import { requireAuth } from "./middleware/auth.js";

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;
const MODEL_NAME = "gemini-3.5-flash-lite";

// Middleware
app.use((req, res, next) => {
    const origin = req.headers.origin;
    res.setHeader("Access-Control-Allow-Origin", origin || "*");
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    if (req.method === "OPTIONS") {
        return res.sendStatus(204);
    }
    return next();
});
app.use(express.json({ limit: "2mb" }));

const MODE_INSTRUCTIONS = {
    quick: "Keep the answer concise, crisp, and direct. Use 1 web search if needed to verify facts, and summarize key takeaways with inline Markdown source links.",
    balanced: "Perform targeted web searches and fetch key pages when helpful. Deliver a well-structured Markdown answer with clear headings, bullet points, and inline Markdown source links ([Title](url)).",
    deep: "Conduct thorough, multi-step research. Search from multiple angles, use fetch_url on the most authoritative sources to extract deeper evidence, cross-check facts, and write a comprehensive, richly structured Markdown research brief with tables/comparisons where useful and inline citations.",
};

function buildSystemPrompt(mode = "balanced") {
    const modeRule = MODE_INSTRUCTIONS[mode] || MODE_INSTRUCTIONS.balanced;
    return [
        "You are ResearchX, an expert autonomous AI research agent.",
        "You have access to two live tools: `webSearch` (for searching the web) and `fetch_url` (for reading a webpage in full Markdown).",
        "When answering factual, recent, technical, comparative, or exploratory questions, actively use your tools to gather grounded evidence.",
        "Always cite sources you actually used with inline Markdown links like [Source Title](https://example.com). Never fabricate URLs or statistics.",
        "If tool results contain an error or limited data, be transparent about what you verified.",
        `Research mode (${mode}): ${modeRule}`,
    ].join(" ");
}

function extractText(content) {
    if (!content) return "";
    if (typeof content === "string") return content;
    if (Array.isArray(content)) {
        return content
            .map((part) => {
                if (typeof part === "string") return part;
                if (part && typeof part === "object" && typeof part.text === "string") {
                    return part.text;
                }
                return "";
            })
            .filter(Boolean)
            .join("");
    }
    return String(content);
}

function safeJsonParse(value) {
    if (typeof value !== "string") return value;
    try {
        return JSON.parse(value);
    } catch {
        return null;
    }
}

function getDomain(url) {
    try {
        return new URL(url).hostname.replace(/^www\./, "");
    } catch {
        return "";
    }
}

function collectMetadataFromToolMessage(msg, sourceMap, trace) {
    const name = msg?.name || "tool";
    const parsed = safeJsonParse(extractText(msg?.content));

    if (name === "webSearch" && parsed) {
        const count = Array.isArray(parsed.results) ? parsed.results.length : 0;
        if (Array.isArray(parsed.results)) {
            for (const item of parsed.results) {
                if (!item?.url) continue;
                if (!sourceMap.has(item.url)) {
                    sourceMap.set(item.url, {
                        title: item.title || item.displayUrl || getDomain(item.url) || item.url,
                        url: item.url,
                        domain: getDomain(item.url),
                        displayUrl: item.displayUrl || "",
                        snippet: item.snippet || (item.highlights?.[0] ?? ""),
                        highlights: Array.isArray(item.highlights) ? item.highlights : [],
                        favicon: item.favicon || "",
                        publishedAt: item.publishedAt || null,
                        score: typeof item.score === "number" ? item.score : null,
                        fetched: false,
                    });
                }
            }
        }
        trace.push({
            id: `search-${Date.now()}-${trace.length}`,
            type: "tool_result",
            tool: "webSearch",
            query: parsed.query || "",
            count,
            latencyMs: parsed.latencyMs ?? null,
            error: parsed.error || null,
        });
    } else if (name === "fetch_url" && parsed) {
        if (parsed.url) {
            const existing = sourceMap.get(parsed.url);
            if (existing) {
                existing.fetched = !parsed.error;
                if (!existing.title && parsed.title) existing.title = parsed.title;
            } else if (!parsed.error) {
                sourceMap.set(parsed.url, {
                    title: parsed.title || getDomain(parsed.url) || parsed.url,
                    url: parsed.url,
                    domain: getDomain(parsed.url),
                    displayUrl: parsed.url,
                    snippet: "",
                    highlights: [],
                    favicon: "",
                    publishedAt: null,
                    score: null,
                    fetched: true,
                });
            }
        }
        trace.push({
            id: `fetch-${Date.now()}-${trace.length}`,
            type: "tool_result",
            tool: "fetch_url",
            url: parsed.url || "",
            title: parsed.title || "",
            error: parsed.error || null,
        });
    }
}

function buildInputMessages({ query, history = [], mode = "balanced" }) {
    const msgs = [new SystemMessage(buildSystemPrompt(mode))];
    const recentHistory = Array.isArray(history) ? history.slice(-12) : [];

    for (const item of recentHistory) {
        if (!item || typeof item.content !== "string" || !item.content.trim()) continue;
        if (item.role === "user") {
            msgs.push(new HumanMessage(item.content));
        } else if (item.role === "assistant") {
            msgs.push(new AIMessage(item.content));
        }
    }

    msgs.push(new HumanMessage(query.trim()));
    return msgs;
}

function formatErrorMessage(error) {
    const message = error?.message || "Something went wrong while running ResearchX.";
    if (/API key|authentication|401|403/i.test(message)) {
        return "API authentication failed. Please verify GOOGLE_API_KEY and ATIVE_AI_KEY in backend/.env.";
    }
    if (/rate limit|429|quota/i.test(message)) {
        return "Rate limit or quota exceeded by the AI/search provider. Please wait a moment and try again.";
    }
    return message;
}

// Auth routes
app.use("/auth", authRoutes);

// Health check
app.get("/health", (req, res) => {
    return res.json({
        message: "healthy",
        service: "ResearchX Agent API",
        model: MODEL_NAME,
        tools: tools.map((t) => t.name),
        authEnabled: true,
        hasGoogleKey: Boolean(process.env.GOOGLE_API_KEY),
        hasAteveKey: Boolean(process.env.ATIVE_AI_KEY || process.env.ATEVE_API_KEY),
        timestamp: new Date().toISOString(),
    });
});

// Standard Chat API (JSON) - Protected by JWT
app.post("/chat", requireAuth, async (req, res) => {
    const startedAt = Date.now();
    try {
        const { query, history, mode } = req.body || {};

        if (!query || typeof query !== "string" || !query.trim()) {
            return res.status(400).json({
                error: "Query is required",
            });
        }

        const inputMessages = buildInputMessages({ query, history, mode });
        const resultState = await graph.invoke(
            { messages: inputMessages },
            { recursionLimit: mode === "deep" ? 18 : 12 }
        );

        const messages = resultState?.messages || [];
        const sourceMap = new Map();
        const trace = [];

        for (const msg of messages) {
            const msgType = typeof msg._getType === "function" ? msg._getType() : msg.role;
            if (msg?.tool_calls?.length > 0) {
                for (const tc of msg.tool_calls) {
                    trace.push({
                        id: tc.id || `call-${trace.length}`,
                        type: "tool_call",
                        tool: tc.name,
                        args: tc.args || {},
                    });
                }
            }
            if (msgType === "tool") {
                collectMetadataFromToolMessage(msg, sourceMap, trace);
            }
        }

        const finalMessage = messages.at(-1);
        const responseText = extractText(finalMessage?.content);

        return res.json({
            response: responseText,
            sources: Array.from(sourceMap.values()),
            trace,
            meta: {
                model: MODEL_NAME,
                mode: mode || "balanced",
                latencyMs: Date.now() - startedAt,
                stepCount: trace.length,
            },
        });
    } catch (error) {
        console.error("Chat API Error:", error);
        return res.status(500).json({
            error: formatErrorMessage(error),
        });
    }
});

// Streaming Chat API (Server-Sent Events) for live LangGraph execution trace - Protected by JWT
app.post("/chat/stream", requireAuth, async (req, res) => {
    const startedAt = Date.now();
    const { query, history, mode } = req.body || {};

    if (!query || typeof query !== "string" || !query.trim()) {
        return res.status(400).json({
            error: "Query is required",
        });
    }

    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    let closed = false;
    res.on("close", () => {
        if (!res.writableEnded) {
            closed = true;
        }
    });

    const sendEvent = (event, payload) => {
        if (closed || res.writableEnded) return;
        res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
    };

    try {
        sendEvent("status", { node: "start", label: "Initializing ResearchX agent" });

        const inputMessages = buildInputMessages({ query, history, mode });
        const sourceMap = new Map();
        const trace = [];
        let finalResponse = "";
        let llmPass = 0;

        const stream = await graph.stream(
            { messages: inputMessages },
            {
                streamMode: "updates",
                recursionLimit: mode === "deep" ? 18 : 12,
            }
        );

        for await (const update of stream) {
            if (closed) break;

            if (update?.llm?.messages?.length) {
                llmPass += 1;
                const aiMsg = update.llm.messages.at(-1);

                if (aiMsg?.tool_calls?.length > 0) {
                    const step = {
                        id: `llm-plan-${llmPass}-${Date.now()}`,
                        type: "llm",
                        pass: llmPass,
                        action: "planning",
                        toolCount: aiMsg.tool_calls.length,
                        timestamp: Date.now() - startedAt,
                    };
                    trace.push(step);
                    sendEvent("trace", step);

                    for (const tc of aiMsg.tool_calls) {
                        const callStep = {
                            id: tc.id || `call-${Date.now()}-${trace.length}`,
                            type: "tool_call",
                            tool: tc.name,
                            args: tc.args || {},
                            timestamp: Date.now() - startedAt,
                        };
                        trace.push(callStep);
                        sendEvent("trace", callStep);
                    }
                    sendEvent("status", {
                        node: "toolNode",
                        label: aiMsg.tool_calls.some((tc) => tc.name === "fetch_url")
                            ? "Reading referenced webpages"
                            : "Searching live web sources",
                    });
                } else {
                    finalResponse = extractText(aiMsg?.content);
                    const step = {
                        id: `llm-final-${llmPass}-${Date.now()}`,
                        type: "llm",
                        pass: llmPass,
                        action: "synthesizing",
                        timestamp: Date.now() - startedAt,
                    };
                    trace.push(step);
                    sendEvent("trace", step);
                    sendEvent("status", { node: "end", label: "Finalizing research brief" });
                }
            }

            if (update?.toolNode?.messages?.length) {
                for (const toolMsg of update.toolNode.messages) {
                    const prevCount = trace.length;
                    collectMetadataFromToolMessage(toolMsg, sourceMap, trace);
                    const newSteps = trace.slice(prevCount).map((s) => ({
                        ...s,
                        timestamp: Date.now() - startedAt,
                    }));
                    for (const s of newSteps) {
                        sendEvent("trace", s);
                    }
                }
                sendEvent("sources", { sources: Array.from(sourceMap.values()) });
                sendEvent("status", { node: "llm", label: "Analyzing findings and cross-checking" });
            }
        }

        if (!closed) {
            sendEvent("final", {
                response: finalResponse,
                sources: Array.from(sourceMap.values()),
                trace,
                meta: {
                    model: MODEL_NAME,
                    mode: mode || "balanced",
                    latencyMs: Date.now() - startedAt,
                    stepCount: trace.length,
                },
            });
        }
    } catch (error) {
        console.error("Chat Stream API Error:", error);
        if (!closed) {
            sendEvent("error", { error: formatErrorMessage(error) });
        }
    } finally {
        if (!res.writableEnded) {
            res.end();
        }
    }
});

// Start server
app.listen(port, () => {
    console.log(`ResearchX backend started at http://localhost:${port}`);
});
