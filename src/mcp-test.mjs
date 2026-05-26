import "dotenv/config";
import { MultiServerMCPClient } from "@langchain/mcp-adapters";
import { ChatOpenAI } from "@langchain/openai";
import chalk from "chalk";
import { HumanMessage, SystemMessage, ToolMessage } from "@langchain/core/messages";
import { tool } from "@langchain/core/tools";

const model = new ChatOpenAI({
    modelName: "qwen-plus",
    apiKey: process.env.OPENAI_API_KEY,
    configuration: {
        baseURL: process.env.OPENAI_BASE_URL,
    },
});

const mcpClient = new MultiServerMCPClient({
    mcpServers: {
        "my-mcp-server": {
            command: "node",
            args: ["/Users/zhangfangyuan/TestSprite/tool-test/src/my-mcp-server.mjs"],
        },
        "amap-maps-streamableHTTP":{
            "url": "https://mcp.amap.com/mcp?key=" + process.env.AMAP_MAPS_API_KEY
        },
        "filesystem": {
            command: "npx",
            args: [
                "-y",
                "@modelcontextprotocol/server-filesystem",
                ...(process.env.ALLOWED_PATHS.split(",") || "")
            ]
        },
        "chrome-devtools": {
            command: "npx",
            args: [
                "-y",
                "chrome-devtools-mcp@latest"
            ]
        }
    }
});

const tools = await mcpClient.getTools();
const modelWithTools = model.bindTools(tools);

async function runAgentWithTools(query, maxIterations = 30) {
    const messages = [
        new HumanMessage(query)
    ]

    for (let i = 0; i < maxIterations; i++) {
        console.log(chalk.bgGreen(`⌛️ waiting for AI thinking...`));
        const response = await modelWithTools.invoke(messages);
        messages.push(response);

        if (!response.tool_calls || response.tool_calls.length === 0) {
            console.log(`\nAI response: \n${response.content}\n`);
            return response.content;
        }

        console.log(`🔍 detected ${response.tool_calls.length} tool calls`);
        console.log(
            chalk.bgYellow(
                `AI is calling tools: ${response.tool_calls.map((call) => call.name).join(", ")}`,
            ),
        );

        for (const toolCall of response.tool_calls) {
            const foundTool = tools.find((tool) => tool.name === toolCall.name);
            if(foundTool) {
                const toolResult = await foundTool.invoke(toolCall.args);

                // make sure content is string
                let contentStr;
                if(typeof toolResult === "string") {
                    contentStr = toolResult;
                }else if(toolResult && toolResult.text) {
                    contentStr = toolResult.text;
                }
                messages.push(new ToolMessage({
                    content: contentStr,
                    tool_call_id: toolCall.id,
                }));
            }
        }
    }

    return messages[messages.length - 1].content;
}

// await runAgentWithTools("Hotel around Xi'an Bei Station and routes to them and save route plan into a .md file at /Users/zhangfangyuan/Desktop");
await runAgentWithTools("For the top3 closest hotels around Xi'an Bei Station, get pictures of these hotels, open browser to show each hotel's pictures, each tab for each hotel, and change page title to hotel name");

await mcpClient.close();