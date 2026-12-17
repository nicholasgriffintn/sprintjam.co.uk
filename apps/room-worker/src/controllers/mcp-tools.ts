import { McpServer } from "@modelcontextprotocol/server";
import type { RoomWorkerEnv } from "@sprintjam/types";

import {
  addTicketInputSchema,
  castVoteInputSchema,
  createRoomInputSchema,
  joinRoomInputSchema,
  roomKeyInputSchema,
  ticketIdInputSchema,
  updateTicketInputSchema,
} from "../lib/mcp-schema";
import { createMcpRoom, executeRoomAction, joinMcpRoom } from "./mcp-service";

export interface McpOAuthUser {
  workspaceUserId: number;
  name: string;
  email: string;
}

export function createSprintJamMcpServer(
  request: Request,
  env: RoomWorkerEnv,
  user: McpOAuthUser,
) {
  const server = new McpServer({ name: "SprintJam", version: "1.0.0" });

  server.registerTool(
    "create_room",
    {
      title: "Create room",
      description: "Create a planning poker room.",
      inputSchema: createRoomInputSchema,
      annotations: { destructiveHint: false },
    },
    async (input) =>
      runTool(() =>
        createMcpRoom(request, env, user.workspaceUserId, user.name, input),
      ),
  );

  server.registerTool(
    "join_room",
    {
      title: "Join room",
      description:
        "Join an existing planning room. Protected rooms require their passcode.",
      inputSchema: joinRoomInputSchema,
      annotations: { destructiveHint: false },
    },
    async (input) =>
      runTool(() =>
        joinMcpRoom(request, env, user.workspaceUserId, user.name, input),
      ),
  );

  server.registerTool(
    "get_room_state",
    {
      title: "Read room",
      description:
        "Read room settings, participants, tickets, and voting state. Unrevealed vote values stay hidden.",
      inputSchema: roomKeyInputSchema,
      annotations: { readOnlyHint: true },
    },
    async (input) =>
      runTool(() =>
        executeRoomAction(env, {
          ...input,
          workspaceUserId: user.workspaceUserId,
          action: "get_room_state",
        }),
      ),
  );

  server.registerTool(
    "add_ticket",
    {
      title: "Add ticket",
      description:
        "Add a ticket to the room queue. The room must have ticket queue enabled.",
      inputSchema: addTicketInputSchema,
      annotations: { destructiveHint: false },
    },
    async (input) =>
      runTool(() =>
        executeRoomAction(env, {
          ...input,
          workspaceUserId: user.workspaceUserId,
          action: "add_ticket",
        }),
      ),
  );

  server.registerTool(
    "update_ticket",
    {
      title: "Update ticket",
      description: "Update a queued ticket using its room ticket ID.",
      inputSchema: updateTicketInputSchema,
      annotations: { destructiveHint: false },
    },
    async (input) =>
      runTool(() =>
        executeRoomAction(env, {
          ...input,
          workspaceUserId: user.workspaceUserId,
          action: "update_ticket",
        }),
      ),
  );

  server.registerTool(
    "delete_ticket",
    {
      title: "Delete ticket",
      description:
        "Delete a queued ticket. The current ticket must be changed first.",
      inputSchema: ticketIdInputSchema,
      annotations: { destructiveHint: true },
    },
    async (input) =>
      runTool(() =>
        executeRoomAction(env, {
          ...input,
          workspaceUserId: user.workspaceUserId,
          action: "delete_ticket",
        }),
      ),
  );

  server.registerTool(
    "select_ticket",
    {
      title: "Select ticket",
      description: "Select a pending ticket as the room's current ticket.",
      inputSchema: ticketIdInputSchema,
      annotations: { destructiveHint: false },
    },
    async (input) =>
      runTool(() =>
        executeRoomAction(env, {
          ...input,
          workspaceUserId: user.workspaceUserId,
          action: "select_ticket",
        }),
      ),
  );

  server.registerTool(
    "cast_vote",
    {
      title: "Cast vote",
      description:
        "Cast a planning poker vote using an available estimate value, or structured criteria scores when structured voting is enabled.",
      inputSchema: castVoteInputSchema,
      annotations: { destructiveHint: false },
    },
    async (input) =>
      runTool(() =>
        executeRoomAction(env, {
          ...input,
          workspaceUserId: user.workspaceUserId,
          action: "cast_vote",
        }),
      ),
  );

  for (const action of ["reveal_votes", "reset_votes"] as const) {
    server.registerTool(
      action,
      {
        title: action === "reveal_votes" ? "Reveal votes" : "Reset votes",
        description:
          action === "reveal_votes"
            ? "Reveal the current round's votes."
            : "Clear all votes for the current round.",
        inputSchema: roomKeyInputSchema,
        annotations: {
          destructiveHint: action === "reset_votes",
          readOnlyHint: false,
        },
      },
      async (input) =>
        runTool(() =>
          executeRoomAction(env, {
            ...input,
            workspaceUserId: user.workspaceUserId,
            action,
          }),
        ),
    );
  }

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
