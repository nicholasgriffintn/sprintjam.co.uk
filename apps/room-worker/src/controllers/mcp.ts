import { createMcpHandler } from "@modelcontextprotocol/server";
import type { RoomWorkerEnv } from "@sprintjam/types";

import { createSprintJamMcpServer } from "./mcp-tools";

export async function handleMcpRequest(
  request: Request,
  env: RoomWorkerEnv,
): Promise<Response> {
  if (request.method === "OPTIONS") {
    return withMcpHeaders(new Response(null, { status: 204 }));
  }

  const handler = createMcpHandler(
    () => createSprintJamMcpServer(request, env),
    {
      legacy: "stateless",
      onerror: (error) => console.error("[mcp] Request failed:", error),
    },
  );

  return withMcpHeaders(await handler.fetch(request));
}

function withMcpHeaders(response: Response) {
  const headers = new Headers(response.headers);
  headers.set("Access-Control-Allow-Origin", "*");
  headers.set("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  headers.set(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, Mcp-Protocol-Version, Mcp-Session-Id, Mcp-Method, Mcp-Name",
  );
  headers.set(
    "Access-Control-Expose-Headers",
    "Mcp-Protocol-Version, Mcp-Session-Id, Mcp-Method, Mcp-Name",
  );
  headers.set("Cache-Control", "no-store");

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
