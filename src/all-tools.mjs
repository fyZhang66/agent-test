import { tool } from "@langchain/core/tools";
import fs from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { spawn } from "node:child_process";

// read file tool
const readFileTool = tool(
  async ({ filePath }) => {
    const content = await fs.readFile(filePath, "utf-8");
    console.log(
      `[tool call] read_file(${filePath}) - success got ${content.length} chars`,
    );
    return `file content: \n${content}`;
  },
  {
    name: "read_file",
    description:
      "use this tool to read file content. Use this tool when user ask for file content, code detail, analysis file content, etc. Input is file path, could be absolute or relative path.",
    schema: z.object({
      filePath: z
        .string()
        .describe(
          "the path of the file to read, could be absolute or relative path",
        ),
    }),
  },
);

// write file tool
const writeFileTool = tool(
  async ({ filePath, content }) => {
    try {
      const dir = path.dirname(filePath);
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(filePath, content, "utf-8");
      console.log(
        `[tool call] write_file(${filePath}) - success write ${content.length} chars`,
      );
      return `success write file ${filePath}`;
    } catch (error) {
      console.error(`[Error]: ${error.message}`);
      throw error;
    }
  },
  {
    name: "write_file",
    description:
      "write file content to a specific path, and create dir if not exist.",
    schema: z.object({
      filePath: z.string().describe("file path to write"),
      content: z.string().describe("content to write into file"),
    }),
  },
);

// execute command tool
const executeCommandTool = tool(
  async ({ command, workingDir }) => {
    const cwd = workingDir || process.cwd();
    console.log(
      `[tool call] execute_command("${command}") - working directory: ${cwd}`,
    );

    return new Promise((resolve, reject) => {
      const [cmd, ...args] = command.split(" ");

      const child = spawn(cmd, args, {
        cwd,
        stdio: "inherit",
        shell: true,
      });

      let errorMsg = "";

      child.on("error", (err) => {
        errorMsg = err.message;
      });

      child.on("close", (code) => {
        if (code === 0) {
          console.log(`[tool call] execute_command("${command}") - success`);

          const cwdInfo = workingDir
            ? `\n\nImportant: the command is executed in ${workingDir} directory successfully. For further command execution in this project, use workingDir: "${workingDir}" as parameter, do not use cd command.`
            : "";
          resolve(`success execute command: "${command}".${cwdInfo}`);
        } else {
          console.error(
            `[tool_call] execute_command("${command}") - failed with code ${code}.`,
          );
          resolve(
            `failed to execute command: "${command}". Error code: ${code}. ${errorMsg ? `\nError message: ${errorMsg}` : ""}`,
          );
        }
      });
    });
  },
  {
    name: "execute_command",
    description:
      "execute system command, support specify working directory, live output streaming.",
    schema: z.object({
      command: z.string().describe("the system command to execute"),
      workingDir: z
        .string()
        .optional()
        .describe(
          "the working directory to execute the command, if not specified, use current process directory",
        ),
    }),
  },
);

// list dir tool
const listDirTool = tool(
   async({ dirPath })=>{
    try {
        const files = await fs.readdir(dirPath);
        console.log(`[tool call] list_dir(${dirPath}) - success got ${files.length} items`);
        return `dir content: \n${files.join("\n")}`;
    } catch (error) {
        console.error(`[tool call] list_dir(${dirPath}) - failed: ${error.message}`);
        return `Error: failed to list dir ${dirPath}. ${error.message}`;
    }
   },
   {
    name: "list_dir",
    description: "list files in a directory.",
    schema: z.object({
        dirPath: z.string().describe("the path of the directory to list"),
    })
   }
)

export { readFileTool, writeFileTool, executeCommandTool, listDirTool };


