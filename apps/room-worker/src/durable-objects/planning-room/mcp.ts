import type { RoomData } from "@sprintjam/types";
import { createJsonResponse } from "@sprintjam/utils";

import type { PlanningRoom } from ".";
import { anonymizeRoomData, findCanonicalUserName } from "../../lib/room-data";
import { mcpRoomActionSchema } from "../../lib/mcp-schema";

export async function handleMcpRoomAction(
  room: PlanningRoom,
  request: Request,
): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return createJsonResponse({ error: "Invalid room action" }, 400);
  }

  const parsedAction = mcpRoomActionSchema.safeParse(body);
  if (!parsedAction.success) {
    return createJsonResponse({ error: "Invalid room action" }, 400);
  }

  const action = parsedAction.data;
  const roomData = await room.getRoomData();
  if (
    !roomData ||
    roomData.key.toUpperCase() !== action.roomKey.toUpperCase()
  ) {
    return createJsonResponse({ error: "Room not found" }, 404);
  }

  const userName = findCanonicalUserName(roomData, action.name);
  if (
    !userName ||
    !room.repository.validateSessionToken(userName, action.sessionToken)
  ) {
    return createJsonResponse({ error: "Invalid room session" }, 401);
  }

  if (action.action === "get_room_state") {
    return createRoomResponse(roomData);
  }

  if (roomData.spectators?.includes(userName)) {
    return createJsonResponse(
      { error: "Spectators cannot change room state" },
      403,
    );
  }

  switch (action.action) {
    case "add_ticket": {
      const permissionError = checkQueuePermissions(roomData, userName);
      if (permissionError) return permissionError;
      if (
        action.ticket.ticketId &&
        room.repository.getTicketByTicketKey(action.ticket.ticketId)
      ) {
        return createJsonResponse({ error: "Ticket already exists" }, 409);
      }
      await room.handleAddTicket(userName, action.ticket);
      break;
    }
    case "update_ticket": {
      const permissionError = checkQueuePermissions(roomData, userName);
      if (permissionError) return permissionError;
      const ticket = room.repository.getTicketById(action.ticketId);
      if (!ticket) {
        return createJsonResponse({ error: "Ticket not found" }, 404);
      }
      if (
        action.updates.ticketId &&
        action.updates.ticketId !== ticket.ticketId &&
        room.repository.getTicketByTicketKey(action.updates.ticketId)
      ) {
        return createJsonResponse({ error: "Ticket already exists" }, 409);
      }
      await room.handleUpdateTicket(userName, action.ticketId, action.updates);
      break;
    }
    case "delete_ticket": {
      const permissionError = checkQueuePermissions(roomData, userName);
      if (permissionError) return permissionError;
      if (!room.repository.getTicketById(action.ticketId)) {
        return createJsonResponse({ error: "Ticket not found" }, 404);
      }
      if (roomData.currentTicket?.id === action.ticketId) {
        return createJsonResponse(
          { error: "Select another ticket before deleting the current ticket" },
          409,
        );
      }
      await room.handleDeleteTicket(userName, action.ticketId);
      break;
    }
    case "select_ticket": {
      const permissionError = checkQueuePermissions(roomData, userName);
      if (permissionError) return permissionError;
      const ticket = room.repository.getTicketById(action.ticketId);
      if (!ticket) {
        return createJsonResponse({ error: "Ticket not found" }, 404);
      }
      if (ticket.status !== "pending") {
        return createJsonResponse(
          { error: "Only pending tickets can be selected" },
          409,
        );
      }
      await room.handleSelectTicket(userName, action.ticketId);
      break;
    }
    case "cast_vote": {
      if (!roomData.users.includes(userName)) {
        return createJsonResponse({ error: "Only participants can vote" }, 403);
      }
      if (
        roomData.showVotes &&
        !roomData.settings.allowVotingAfterReveal &&
        !roomData.settings.alwaysRevealVotes
      ) {
        return createJsonResponse(
          { error: "Voting is not allowed after votes are revealed" },
          403,
        );
      }
      if (typeof action.vote !== "object") {
        const options = roomData.settings.estimateOptions.map(String);
        if (!options.includes(String(action.vote))) {
          return createJsonResponse({ error: "Vote is not available" }, 400);
        }
      } else if (!roomData.settings.enableStructuredVoting) {
        return createJsonResponse(
          { error: "Structured voting is disabled for this room" },
          400,
        );
      }
      await room.handleVote(userName, action.vote);
      break;
    }
    case "reveal_votes": {
      if (
        roomData.moderator !== userName &&
        !roomData.settings.allowOthersToShowEstimates
      ) {
        return createJsonResponse(
          { error: "Only the moderator can reveal votes" },
          403,
        );
      }
      if (!roomData.showVotes) {
        await room.handleShowVotes(userName);
      }
      break;
    }
    case "reset_votes": {
      if (
        roomData.moderator !== userName &&
        !roomData.settings.allowOthersToDeleteEstimates
      ) {
        return createJsonResponse(
          { error: "Only the moderator can reset votes" },
          403,
        );
      }
      await room.handleResetVotes(userName);
      break;
    }
  }

  const updatedRoom = await room.getRoomData();
  return updatedRoom
    ? createRoomResponse(updatedRoom)
    : createJsonResponse({ error: "Room data unavailable" }, 500);
}

function checkQueuePermissions(roomData: RoomData, userName: string) {
  if (!roomData.settings.enableTicketQueue) {
    return createJsonResponse({ error: "Ticket queue is disabled" }, 400);
  }
  if (
    roomData.moderator !== userName &&
    !roomData.settings.allowOthersToManageQueue
  ) {
    return createJsonResponse(
      { error: "You do not have permission to manage tickets" },
      403,
    );
  }
  return undefined;
}

function createRoomResponse(roomData: RoomData) {
  const visibleRoom = anonymizeRoomData(roomData);
  if (!visibleRoom.showVotes) {
    visibleRoom.votes = Object.fromEntries(
      Object.keys(visibleRoom.votes).map((name) => [name, null]),
    );
    visibleRoom.structuredVotes = undefined;
  }

  return createJsonResponse({ success: true, room: visibleRoom });
}
