import {
  AuthorizationError,
  CimdFetchError,
  getOAuthApi,
  insufficientScope,
  OAuthProvider,
  type OAuthProviderOptions,
} from "@cloudflare/workers-oauth-provider";
import { MCP_SCOPES, type RoomWorkerEnv } from "@sprintjam/types";
import { z } from "zod";

import {
  beginMcpConsent,
  mcpTokenLifetime,
  submitMcpConsent,
} from "../lib/mcp-consent";
import { handleRequest } from "../routes/router";
import { handleMcpRequest } from "./mcp";
import type { McpOAuthUser } from "./mcp-tools";

const DEFAULT_MCP_ORIGIN = "https://sprintjam.co.uk";

const oauthContextSchema = z.object({
  props: z.object({
    workspaceUserId: z.number().int().positive(),
    name: z.string().min(1),
    email: z.string().email(),
  }),
  auth: z.object({
    token: z.string().min(1),
    audience: z.string().min(1),
    expiresAt: z.number().optional(),
    scope: z.array(z.string()),
    userId: z.string().optional(),
    clientId: z.string().optional(),
  }),
});

const userResponseSchema = z.object({
  user: z.object({
    id: z.number().int().positive(),
    email: z.string().email(),
    name: z.string().nullable(),
  }),
});

const toolCallSchema = z.object({
  method: z.literal("tools/call"),
  params: z.object({ name: z.string() }).passthrough(),
});

const writeToolNames = new Set([
  "create_room",
  "join_room",
  "add_ticket",
  "update_ticket",
  "delete_ticket",
  "select_ticket",
  "cast_vote",
  "reveal_votes",
  "reset_votes",
]);

function createOAuthOptions(
  origin: string,
): OAuthProviderOptions<RoomWorkerEnv> {
  return {
    apiRoute: "/mcp",
    apiHandler: {
      async fetch(request, env, context) {
        const oauthContext = oauthContextSchema.safeParse(context);
        if (!oauthContext.success) {
          return Response.json(
            { error: "Invalid OAuth context" },
            { status: 401 },
          );
        }

        if (
          (await requestNeedsWriteScope(request)) &&
          !oauthContext.data.auth.scope.includes("mcp:write")
        ) {
          return insufficientScope(oauthContext.data.auth, [
            "mcp:read",
            "mcp:write",
          ]);
        }

        const user: McpOAuthUser = oauthContext.data.props;
        return handleMcpRequest(request, env, user);
      },
    },
    defaultHandler: {
      async fetch(request, env) {
        if (new URL(request.url).pathname === "/authorize") {
          return handleMcpAuthorizationRequest(request, env);
        }
        return handleRequest(request, env);
      },
    },
    authorizeEndpoint: "/authorize",
    tokenEndpoint: "/oauth/token",
    clientRegistrationEndpoint: "/oauth/register",
    scopesSupported: [...MCP_SCOPES],
    tokenExchangeCallback: mcpTokenLifetime,
    requiredScopes: ["mcp:read"],
    resourceMetadata: {
      resource: `${origin}/mcp`,
      authorization_servers: [origin],
      resource_name: "SprintJam",
    },
    clientIdMetadataDocumentEnabled: true,
  };
}

const oauthOptionsByOrigin = new Map<
  string,
  OAuthProviderOptions<RoomWorkerEnv>
>();
const oauthProvidersByOrigin = new Map<string, OAuthProvider<RoomWorkerEnv>>();

function getMcpOrigin(env: RoomWorkerEnv) {
  return env.MCP_ORIGIN ?? DEFAULT_MCP_ORIGIN;
}

function getOAuthOptions(env: RoomWorkerEnv) {
  const origin = getMcpOrigin(env);
  let options = oauthOptionsByOrigin.get(origin);
  if (!options) {
    options = createOAuthOptions(origin);
    oauthOptionsByOrigin.set(origin, options);
  }
  return options;
}

export function getMcpOAuthProvider(env: RoomWorkerEnv) {
  const origin = getMcpOrigin(env);
  let provider = oauthProvidersByOrigin.get(origin);
  if (!provider) {
    provider = new OAuthProvider(getOAuthOptions(env));
    oauthProvidersByOrigin.set(origin, provider);
  }
  return provider;
}

async function handleMcpAuthorizationRequest(
  request: Request,
  env: RoomWorkerEnv,
): Promise<Response> {
  const oauth = getOAuthApi(getOAuthOptions(env), env);
  const user = await getWorkspaceUser(request, env);

  if (!user) {
    return redirectToWorkspaceLogin(request);
  }

  try {
    if (request.method === "GET") {
      return await beginMcpConsent(request, oauth, user.email);
    }
    if (request.method === "POST") {
      return await submitMcpConsent(request, oauth, user);
    }
    return new Response("Method not allowed", { status: 405 });
  } catch (error) {
    if (error instanceof AuthorizationError) {
      if (error.redirectTo) {
        return Response.redirect(error.redirectTo, 302);
      }
      return new Response(error.description, {
        status: 400,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    }
    if (error instanceof CimdFetchError) {
      return new Response("This MCP client could not be verified.", {
        status: 400,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    }
    throw error;
  }
}

async function getWorkspaceUser(request: Request, env: RoomWorkerEnv) {
  const cookie = request.headers.get("Cookie");
  if (!cookie) return null;

  const response = await env.AUTH_WORKER.fetch(
    new Request("https://auth-worker/api/auth/me", {
      headers: { Cookie: cookie },
    }),
  );
  if (!response.ok) return null;

  const result = userResponseSchema.safeParse(await response.json());
  if (!result.success) return null;

  const { user } = result.data;
  return {
    workspaceUserId: user.id,
    name: user.name?.trim() || user.email.split("@")[0] || "SprintJam user",
    email: user.email,
  };
}

function redirectToWorkspaceLogin(request: Request) {
  const url = new URL(request.url);
  const loginUrl = new URL("/auth/login", url.origin);
  loginUrl.searchParams.set("returnTo", `${url.pathname}${url.search}`);
  return Response.redirect(loginUrl.href, 302);
}

async function requestNeedsWriteScope(request: Request) {
  if (request.method !== "POST") return false;
  try {
    const body: unknown = await request.clone().json();
    const messages = Array.isArray(body) ? body : [body];
    return messages.some((message) => {
      const toolCall = toolCallSchema.safeParse(message);
      return toolCall.success && writeToolNames.has(toolCall.data.params.name);
    });
  } catch {
    return false;
  }
}

export function withMcpOAuthCors(response: Response) {
  const headers = new Headers(response.headers);
  headers.set("Access-Control-Allow-Origin", "*");
  headers.set("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  headers.set(
    "Access-Control-Allow-Headers",
    "Authorization, Content-Type, Mcp-Protocol-Version, Mcp-Session-Id, Mcp-Method, Mcp-Name",
  );
  headers.set(
    "Access-Control-Expose-Headers",
    "Mcp-Protocol-Version, Mcp-Session-Id, Mcp-Method, Mcp-Name, WWW-Authenticate",
  );
  headers.set("Cache-Control", "no-store");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
