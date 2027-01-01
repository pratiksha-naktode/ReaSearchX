import { MessagesAnnotation, StateGraph } from "@langchain/langgraph";
import llm from "./config/llm.js";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import webSearchTool from "./tools/webSearchTool.js";
import FetchTool from "./tools/fetchTool.js";

export const tools = [webSearchTool, FetchTool];

const llmWithTools = llm.bindTools(tools);

const llmRes = async (state) => {
    const response = await llmWithTools.invoke(state.messages);
    return { messages: [response] };
};

const toolNode = new ToolNode(tools);

const shouldContinue = (state) => {
    const lastMessage = state.messages.at(-1);
    if (lastMessage?.tool_calls?.length > 0) {
        return "toolNode";
    }
    return "__end__";
};

const graph = new StateGraph(MessagesAnnotation)
    .addNode("llm", llmRes)
    .addNode("toolNode", toolNode)
    .addEdge("__start__", "llm")
    .addConditionalEdges("llm", shouldContinue, {
        toolNode: "toolNode",
        __end__: "__end__",
    })
    .addEdge("toolNode", "llm")
    .compile();

export default graph;
