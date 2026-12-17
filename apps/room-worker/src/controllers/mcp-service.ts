import type { Request as CfRequest } from "@cloudflare/workers-types";
import type { RoomWorkerEnv } from "@sprintjam/types";
import { getRoomSessionToken, getRoomStub } from "@sprintjam/utils";
import { z } from "zod";

import {
  createRoomController,
  joinRoomController,
} from "./room/rooms-controller";
import {
  createRoomInputSchema,
  joinRoomInputSchema,
  mcpRoomActionSchema,
  type McpRoomAction,
} from "../lib/mcp-schema";

const controllerResponseSchema = z
  .object({
    error: z.string().optional(),
    room: z.object({ key: z.string() }).passthrough().optional(),
  })
  .passthrough();

export async function createMcpRoom(
  request: Request,
  env: RoomWorkerEnv,
  input: z.infer<typeof createRoomInputSchema>,
) {
  const response = await createRoomController(
    createControllerRequest(request, input),
    env,
  );
  return getRoomCredentials(response, input.name);
}

export async function joinMcpRoom(
  request: Request,
  env: RoomWorkerEnv,
  input: z.infer<typeof joinRoomInputSchema>,
) {
  await checkJoinRateLimit(request, env);
  const response = await joinRoomController(
    createControllerRequest(request, input),
    env,
  );
  return getRoomCredentials(response, input.name);
}

export async function executeRoomAction(
  env: RoomWorkerEnv,
  action: McpRoomAction,
) {
  const validatedAction = mcpRoomActionSchema.parse(action);
  const roomStub = getRoomStub(env, validatedAction.roomKey);
  const response = await roomStub.fetch(
    new Request("https://internal/mcp/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(validatedAction),
    }) as unknown as CfRequest,
  );
  const result = z
    .record(z.string(), z.unknown())
    .safeParse(await response.json());

  if (!result.success) {
    throw new Error("SprintJam returned an invalid room response");
  }

  if (!response.ok) {
    const message = result.data.error;
    throw new Error(
      typeof message === "string" ? message : "Room action failed",
    );
  }

  return result.data;
}

function createControllerRequest(request: Request, body: unknown): CfRequest {
  const headers = new Headers({ "Content-Type": "application/json" });
  const clientIp = request.headers.get("cf-connecting-ip");
  if (clientIp) {
    headers.set("cf-connecting-ip", clientIp);
  }

  return new Request("https://internal/api/rooms", {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  }) as unknown as CfRequest;
}

async function getRoomCredentials(response: Response, name: string) {
  const parsedBody = controllerResponseSchema.safeParse(await response.json());
  if (!parsedBody.success) {
    throw new Error("SprintJam returned an invalid room response");
  }

  if (!response.ok) {
    throw new Error(parsedBody.data.error ?? "Could not join the room");
  }

  const roomKey = parsedBody.data.room?.key;
  const sessionCookie = response.headers.get("Set-Cookie");
  const sessionToken = sessionCookie
    ? getRoomSessionToken(
        new Request("https://internal", {
          headers: { Cookie: sessionCookie },
        }),
      )
    : null;

  if (!roomKey || !sessionToken) {
    throw new Error("SprintJam did not return room access details");
  }

  return {
    roomKey,
    name,
    sessionToken,
    message:
      "Pass roomKey, name, and sessionToken to the other room tools. Keep sessionToken private.",
  };
}

async function checkJoinRateLimit(request: Request, env: RoomWorkerEnv) {
  if (env.ENABLE_JOIN_RATE_LIMIT !== "true") {
    return;
  }

  if (!env.JOIN_RATE_LIMITER) {
    throw new Error("Room joining is temporarily unavailable");
  }

  const clientIp = request.headers.get("cf-connecting-ip") ?? "unknown";
  const { success } = await env.JOIN_RATE_LIMITER.limit({
    key: `mcp-join:${clientIp}`,
  });

  if (!success) {
    throw new Error("Room join rate limit exceeded");
  }
}
