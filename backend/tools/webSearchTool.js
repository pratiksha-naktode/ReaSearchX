import { tool } from "@langchain/core/tools";
import z from "zod";
import ateve from "../config/ateve.js";

const webSearchTool = tool(
    async ({ query }) => {
        try {
            const response = await ateve.search({
                query,
                maxResults: 10,
                safeSearch: true,
                content: {
                    favicon: true,
                    highlights: true,
                },
            });

            const results = (response?.results || []).map((item) => ({
                title: item.title || item.displayUrl || item.url || "Untitled",
                url: item.url || "",
                displayUrl: item.displayUrl || "",
                snippet: item.snippet || "",
                highlights: Array.isArray(item.highlights) ? item.highlights : [],
                favicon: item.favicon || "",
                publishedAt: item.publishedAt || null,
                score: typeof item.score === "number" ? item.score : null,
            }));

            return JSON.stringify({
                query: response?.query?.original || query,
                latencyMs: response?.latencyMs ?? null,
                count: results.length,
                results,
            });
        } catch (error) {
            console.error("webSearchTool error:", error);
            return JSON.stringify({
                query,
                error: error?.message || "Web search failed",
                count: 0,
                results: [],
            });
        }
    },
    {
        name: "webSearch",
        description: "Search the internet for latest information, news, research papers, documentation, and facts.",
        schema: z.object({
            query: z.string().describe("Concise web search query"),
        }),
    }
);

export default webSearchTool;
