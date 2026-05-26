import "dotenv/config";
import { ChatOpenAI } from "@langchain/openai";
import {
  HumanMessage,
  SystemMessage,
  ToolMessage,
} from "@langchain/core/messages";
import {
  executeCommandTool,
  listDirTool,
  readFileTool,
  writeFileTool,
} from "./all-tools.mjs";
import { tool } from "@langchain/core/tools";
import chalk from "chalk";

const model = new ChatOpenAI({
  modelName: "qwen-plus",
  apiKey: process.env.OPENAI_API_KEY,
  temperature: 0,
  configuration: {
    baseURL: process.env.OPENAI_BASE_URL,
  },
});

const tools = [executeCommandTool, listDirTool, readFileTool, writeFileTool];

const modelWithTools = model.bindTools(tools);

async function runAgentWithTools(query, maxIterations = 30) {
  const messages = [
    new SystemMessage(`You are a helpful project assistant who can use tools to finish tasks.
            
        Current Work Directory: ${process.cwd()}
        
        Available tools:
        - read_file: read file
        - write_file: write file
        - execute_command: execute command in shell (support workingDir parameter)
        - list_dir: list files in a directory

        Important rules - execute_command:
        - workingDir parameter can be used to specify the working directory for command execution.
        - do not use 'cd' command to change directory when using workingDir parameter.
        - wrong usage example: {command: "cd react-app && pnpm install", workingDir: "react-app"}. 
        This is wrong because workingDir has already specified the working directory, 'cd' again will cause issues.
        - correct usage example: {command: "pnpm install", workingDir: "react-app"}.
        This is correct because workingDir has already specified the working dir, just need to run command directly.


        Answer shoudl be short and concise, just include what you did.
        `),
    new HumanMessage(query),
  ];

  for (let i = 0; i < maxIterations; i++) {
    console.log(chalk.bgGreen(`⌛️ waiting for AI thinking...`));
    const response = await modelWithTools.invoke(messages);
    messages.push(response);

    // check if there is tool call in the response
    if (!response.tool_calls || response.tool_calls.length === 0) {
      console.log(chalk.bgGreen(`\n✨ AI final answer:\n${response.content}\n`));
      return response.content;
    }

    for (const toolCall of response.tool_calls) {
      const foundTool = tools.find((tool) => tool.name === toolCall.name);
      if (foundTool) {
        const toolResult = await foundTool.invoke(toolCall.args);
        messages.push(
          new ToolMessage({
            content: toolResult,
            tool_call_id: toolCall.id,
          }),
        );
      }
    }
  }
  return messages[messages.length - 1].content;
}

const case1 = `Create a solid React Todolist project:

1. create project: echo -e "n\nn" | pnpm create vite react-todo-app --template react-ts
2. change src/App.tsx file, implement CRUD functions for todolist:
- add, delete, edit, mark as done
- filter by type(all, doing, done)
- statistics of total count, doing count, done count
- localStorage to persist data
3. add complex css style:
- gradient background (red -> yellow)
- card shadow, radius border
- hover animation
4. add animation:
- add/delete todo item with animation
- use CSS transition
5. list dir to double check.

Attention: use pnpm, feature complete, UI should be nice, animation is a must.

Then in react-todo-app project:
1. use pnpm install to install dependencies.
2. use pnpm run dev to start server.
`

try {
    await runAgentWithTools(case1);
} catch (error) {
    console.error("\nError occurred:", error);
}
