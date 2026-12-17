import { createMcpHandler } from "@modelcontextprotocol/server";
import type { RoomWorkerEnv } from "@sprintjam/types";

import { createSprintJamMcpServer, type McpOAuthUser } from "./mcp-tools";

export async function handleMcpRequest(
  request: Request,
  env: RoomWorkerEnv,
  user: McpOAuthUser,
): Promise<Response> {
  const handler = createMcpHandler(
    () => createSprintJamMcpServer(request, env, user),
    {
      legacy: "stateless",
      onerror: (error) => console.error("[mcp] Request failed:", error),
    },
  );

  return handler.fetch(request);
}
