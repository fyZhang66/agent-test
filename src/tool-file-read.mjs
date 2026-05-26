import "dotenv/config";
import { ChatOpenAI } from "@langchain/openai";
import { tool } from "@langchain/core/tools";
import {
  HumanMessage,
  SystemMessage,
  ToolMessage,
} from "@langchain/core/messages";
import fs from "fs/promises";
import { file, z } from "zod";

const model = new ChatOpenAI({
  modelName: process.env.MODEL_NAME,
  apiKey: process.env.OPENAI_API_KEY,
  temperature: 0,
  configuration: {
    baseURL: process.env.OPENAI_BASE_URL,
  },
});

const readFileTool = tool(
    async({filePath}) => {
        const content = await fs.readFile(filePath, "utf-8");
        console.log(`[tool call] read_file(${filePath}) - success got ${content.length} chars`);
        return `file content: \n${content}`;
    },
    {
        name: "read_file",
        description: "use this tool to read file content. Use this tool when user ask for file content, code detail, analysis file content, etc. Input is file path, could be absolute or relative path.",
        schema: z.object({
            filePath: z.string().describe("the path of the file to read, could be absolute or relative path"),
        })
    }
)

const tools = [readFileTool];


const modelWithTools = model.bindTools(tools);

const messages = [
    new SystemMessage(` You are a helpful code assistant, who can use tools to read file content and explain code in detail.

    Workflow:
    1. call read_file tool when user ask for file content.
    2. wait for file content from the tool response.
    3. analyze and explain based on the file content.


    Available tools:
    - read_file: read file content.
    `),
    new HumanMessage('read file "src/tool-file-read.mjs" and explain the code in detail'),
]

let response = await modelWithTools.invoke(messages);
// console.log(response);

messages.push(response);


// as long as there are tool calls in the response, we need to handle them and feed the tool results back to the model, until there is no more tool call in the response, which means we get the final answer from the model.
while(response.tool_calls && response.tool_calls.length > 0) {
    
    console.log(`\nThere are ${response.tool_calls.length} [tool call]`);

    const toolResults = await Promise.all(
        response.tool_calls.map(async (toolCall) => {
            const tool = tools.find((t) => t.name === toolCall.name);
            if (!tool) {
                throw new Error(`Error: Tool ${toolCall.name} not found`);
            }

            console.log(`\n[tool call] ${toolCall.name} with input ${JSON.stringify(toolCall.args)}`);

            try {
                const result = await tool.invoke(toolCall.args);
                return result;
            } catch (error) {
                return `Error: ${error.message}`;
            }
        })
    )

    response.tool_calls.forEach((toolCall, index) => {
        messages.push(new ToolMessage({
            content: toolResults[index],
            tool_call_id: toolCall.id,
        }))
    });


    response = await modelWithTools.invoke(messages);
    messages.push(response);
}

console.log(`\n[Final response]`);
console.log(response.content);
