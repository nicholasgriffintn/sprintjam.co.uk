import { describe, expect, it, vi } from "vitest";
import { createInitialRoomData } from "@sprintjam/utils";

import type { PlanningRoom } from ".";
import { handleMcpRoomAction } from "./mcp";

const makeRequest = (body: unknown) =>
  new Request("https://internal/mcp/action", {
    method: "POST",
    body: JSON.stringify(body),
  });

const makeRoom = () => {
  const roomData = createInitialRoomData({
    key: "ROOM1",
    users: ["alice"],
    moderator: "alice",
    connectedUsers: { alice: true },
    settings: { enableTicketQueue: true },
  });

  return {
    getRoomData: vi.fn(async () => roomData),
    handleAddTicket: vi.fn(async () => undefined),
    repository: {
      findUserNameByWorkspaceId: vi.fn(() => "alice"),
      getTicketByTicketKey: vi.fn(() => undefined),
    },
  } as unknown as PlanningRoom;
};

describe("handleMcpRoomAction", () => {
  it("adds tickets with an MCP origin", async () => {
    const room = makeRoom();

    const response = await handleMcpRoomAction(
      room,
      makeRequest({
        roomKey: "room1",
        workspaceUserId: 7,
        action: "add_ticket",
        ticket: { title: "Saved cards" },
      }),
    );

    expect(response.status).toBe(200);
    expect(room.handleAddTicket).toHaveBeenCalledWith(
      "alice",
      { title: "Saved cards" },
      "mcp",
    );
  });

  it("rejects users who have not joined the room", async () => {
    const room = makeRoom();
    vi.mocked(room.repository.findUserNameByWorkspaceId).mockReturnValue(
      undefined,
    );

    const response = await handleMcpRoomAction(
      room,
      makeRequest({
        roomKey: "ROOM1",
        workspaceUserId: 7,
        action: "add_ticket",
        ticket: { title: "Saved cards" },
      }),
    );

    expect(response.status).toBe(403);
    expect(room.handleAddTicket).not.toHaveBeenCalled();
  });
});
