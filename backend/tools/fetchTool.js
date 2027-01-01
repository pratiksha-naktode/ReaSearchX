import { tool } from "@langchain/core/tools";
import z from "zod";
import ateve from "../config/ateve.js";

const MAX_CONTENT_CHARS = 12000;

const FetchTool = tool(
    async ({ url }) => {
        try {
            const response = await ateve.fetch(url);
            const rawContent = typeof response?.content === "string" ? response.content : "";
            const truncated = rawContent.length > MAX_CONTENT_CHARS;

            return JSON.stringify({
                url,
                title: response?.title || "",
                content: truncated ? `${rawContent.slice(0, MAX_CONTENT_CHARS)}\n\n[Content truncated]` : rawContent,
                truncated,
            });
        } catch (error) {
            console.error("FetchTool error:", error);
            return JSON.stringify({
                url,
                title: "",
                content: "",
                error: error?.message || "Failed to fetch URL",
            });
        }
    },
    {
        name: "fetch_url",
        description: "Fetch an HTTP(S) URL and extract its full readable content in Markdown.",
        schema: z.object({
            url: z.string().describe("HTTP or HTTPS URL to fetch"),
        }),
    }
);

export default FetchTool;
