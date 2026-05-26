import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

// database
const database = {
  users: {
    "001": {
      id: "001",
      name: "Alice",
      role: "user",
      email: "alice@example.com",
    },
    "002": { id: "002", name: "Bob", role: "admin", email: "bob@example.com" },
    "003": {
      id: "003",
      name: "Charlie",
      role: "user",
      email: "charlie@example.com",
    },
  },
};

const server = new McpServer({
  name: "my-mcp-server",
  version: "1.0.0",
});

server.registerTool(
  "query_users",
  {
    description:
      "query users information from database. input user Id, output user information including id, name, role and email.",
    inputSchema: {
      userId: z.string().describe("user ID, e.g. '001', '002', '003'"),
    },
  },
  async ({ userId }) => {
    const user = database.users[userId];
    if (!user) {
      return {
        content: [
          {
            type: "text",
            text: `User ID ${userId} not found.`,
          },
        ],
      };
    }
    return {
      content: [
        {
          type: "text",
          text: `User information: \n- ID: ${user.id}\n- Name: ${user.name}\n- Role: ${user.role}\n- Email: ${user.email}`,
        },
      ],
    };
  },
);

server.registerResource(
  "guides",
  "docs://guide",
  {
    description: "MCP server usage guides",
    mimeType: "text/plain",
  },
  async () => {
    return {
      contents: [
        {
          uri: "docs://guide",
          mimeType: "text/plain",
          text: `MCP Server Guides:
                Functions: user queries
                Usage: During the conversation with the MCP client like Cursor, Cursor will automatically call these tools`,
        },
      ],
    };
  },
);

const transport = new StdioServerTransport();
await server.connect(transport);
