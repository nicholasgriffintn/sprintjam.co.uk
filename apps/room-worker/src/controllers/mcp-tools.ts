import { McpServer } from "@modelcontextprotocol/server";
import type { RoomWorkerEnv } from "@sprintjam/types";

import {
  addTicketInputSchema,
  castVoteInputSchema,
  createRoomInputSchema,
  joinRoomInputSchema,
  roomCredentialsInputSchema,
  ticketIdInputSchema,
  updateTicketInputSchema,
} from "../lib/mcp-schema";
import { createMcpRoom, executeRoomAction, joinMcpRoom } from "./mcp-service";

export function createSprintJamMcpServer(request: Request, env: RoomWorkerEnv) {
  const server = new McpServer({ name: "SprintJam", version: "1.0.0" });

  server.registerTool(
    "create_room",
    {
      description:
        "Create a planning poker room. Returns roomKey, name, and sessionToken for the other room tools.",
      inputSchema: createRoomInputSchema,
      annotations: { title: "Create room", destructiveHint: false },
    },
    async (input) => runTool(() => createMcpRoom(request, env, input)),
  );

  server.registerTool(
    "join_room",
    {
      description:
        "Join an existing planning room. Protected rooms require their passcode.",
      inputSchema: joinRoomInputSchema,
      annotations: { title: "Join room", destructiveHint: false },
    },
    async (input) => runTool(() => joinMcpRoom(request, env, input)),
  );

  server.registerTool(
    "get_room_state",
    {
      description:
        "Read room settings, participants, tickets, and voting state. Unrevealed vote values stay hidden.",
      inputSchema: roomCredentialsInputSchema,
      annotations: { title: "Read room", readOnlyHint: true },
    },
    async (input) =>
      runTool(() =>
        executeRoomAction(env, { ...input, action: "get_room_state" }),
      ),
  );

  server.registerTool(
    "add_ticket",
    {
      description:
        "Add a ticket to the room queue. The room must have ticket queue enabled.",
      inputSchema: addTicketInputSchema,
      annotations: { title: "Add ticket", destructiveHint: false },
    },
    async (input) =>
      runTool(() => executeRoomAction(env, { ...input, action: "add_ticket" })),
  );

  server.registerTool(
    "update_ticket",
    {
      description: "Update a queued ticket using its room ticket ID.",
      inputSchema: updateTicketInputSchema,
      annotations: { title: "Update ticket", destructiveHint: false },
    },
    async (input) =>
      runTool(() =>
        executeRoomAction(env, { ...input, action: "update_ticket" }),
      ),
  );

  server.registerTool(
    "delete_ticket",
    {
      description:
        "Delete a queued ticket. The current ticket must be changed first.",
      inputSchema: ticketIdInputSchema,
      annotations: { title: "Delete ticket", destructiveHint: true },
    },
    async (input) =>
      runTool(() =>
        executeRoomAction(env, { ...input, action: "delete_ticket" }),
      ),
  );

  server.registerTool(
    "select_ticket",
    {
      description: "Select a pending ticket as the room's current ticket.",
      inputSchema: ticketIdInputSchema,
      annotations: { title: "Select ticket", destructiveHint: false },
    },
    async (input) =>
      runTool(() =>
        executeRoomAction(env, { ...input, action: "select_ticket" }),
      ),
  );

  server.registerTool(
    "cast_vote",
    {
      description:
        "Cast a planning poker vote using an available estimate value, or structured criteria scores when structured voting is enabled.",
      inputSchema: castVoteInputSchema,
      annotations: { title: "Cast vote", destructiveHint: false },
    },
    async (input) =>
      runTool(() => executeRoomAction(env, { ...input, action: "cast_vote" })),
  );

  server.registerTool(
    "reveal_votes",
    {
      description:
        "Reveal the current round's votes. The moderator or an authorised room member can use this tool.",
      inputSchema: roomCredentialsInputSchema,
      annotations: { title: "Reveal votes", destructiveHint: false },
    },
    async (input) =>
      runTool(() =>
        executeRoomAction(env, { ...input, action: "reveal_votes" }),
      ),
  );

  server.registerTool(
    "reset_votes",
    {
      description:
        "Clear all votes for the current round. The moderator or an authorised room member can use this tool.",
      inputSchema: roomCredentialsInputSchema,
      annotations: { title: "Reset votes", destructiveHint: true },
    },
    async (input) =>
      runTool(() =>
        executeRoomAction(env, { ...input, action: "reset_votes" }),
      ),
  );

  return server;
}

async function runTool(operation: () => Promise<unknown>) {
  try {
    return {
      content: [
        { type: "text" as const, text: JSON.stringify(await operation()) },
      ],
    };
  } catch (error) {
    return {
      isError: true,
      content: [
        {
          type: "text" as const,
          text: error instanceof Error ? error.message : "Room action failed",
        },
      ],
    };
  }
}
