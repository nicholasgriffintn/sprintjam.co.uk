import {
  AuthorizationError,
  CimdFetchError,
  getOAuthApi,
  insufficientScope,
  OAuthProvider,
  type ConsentDescription,
  type OAuthProviderOptions,
} from "@cloudflare/workers-oauth-provider";
import type { RoomWorkerEnv } from "@sprintjam/types";
import { z } from "zod";

import { handleRequest } from "../routes/router";
import { handleMcpRequest } from "./mcp";
import type { McpOAuthUser } from "./mcp-tools";

const mcpResource = "https://sprintjam.co.uk/mcp";
const mcpScopes = ["mcp:read", "mcp:write", "offline_access"];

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

const oauthOptions: OAuthProviderOptions<RoomWorkerEnv> = {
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
  scopesSupported: mcpScopes,
  requiredScopes: ["mcp:read"],
  resourceMetadata: {
    resource: mcpResource,
    authorization_servers: ["https://sprintjam.co.uk"],
    resource_name: "SprintJam",
  },
  clientIdMetadataDocumentEnabled: true,
};

export const mcpOAuthProvider = new OAuthProvider(oauthOptions);

async function handleMcpAuthorizationRequest(
  request: Request,
  env: RoomWorkerEnv,
): Promise<Response> {
  const oauth = getOAuthApi(oauthOptions, env);
  const user = await getWorkspaceUser(request, env);

  if (!user) {
    return redirectToWorkspaceLogin(request);
  }

  try {
    if (request.method === "GET") {
      const authorizationRequest = await oauth.parseAuthRequest(request);
      const details = await oauth.describeConsent(authorizationRequest);
      const consent = await oauth.beginConsent(authorizationRequest);
      consent.headers.set("Content-Type", "text/html; charset=utf-8");
      consent.headers.set("Cache-Control", "no-store");
      return new Response(
        renderConsentPage(details, consent.handle, request.url),
        { headers: consent.headers },
      );
    }

    if (request.method !== "POST") {
      return new Response("Method not allowed", { status: 405 });
    }

    const form = await request.formData();
    const handle = form.get("handle");
    if (typeof handle !== "string" || handle.length === 0) {
      return new Response("Consent request expired. Start again.", {
        status: 400,
      });
    }

    if (form.get("decision") !== "approve") {
      const denied = await oauth.denyConsent(request, handle);
      return new Response(null, { status: 302, headers: denied.headers });
    }

    const scope = form.getAll("scope").map(String);
    if (!scope.includes("mcp:read")) {
      return new Response("Read access is required to use SprintJam MCP.", {
        status: 400,
      });
    }

    const approved = await oauth.approveConsent(request, handle, { scope });
    const { redirectTo } = await oauth.completeAuthorization({
      request: approved.request,
      userId: String(user.workspaceUserId),
      metadata: { name: user.name, email: user.email },
      scope: approved.request.scope,
      props: user,
    });
    approved.headers.set("Location", redirectTo);
    return new Response(null, { status: 302, headers: approved.headers });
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

function renderConsentPage(
  details: ConsentDescription,
  handle: string,
  requestUrl: string,
) {
  const scopes = details.scope
    .map((scope) => {
      const description =
        scope === "mcp:read"
          ? "Read room settings, participants, tickets, and voting state"
          : scope === "mcp:write"
            ? "Create and join rooms, manage tickets, and cast or reveal votes"
            : scope === "offline_access"
              ? "Keep access until you revoke it"
              : "Access SprintJam MCP";
      return `<label><input type="checkbox" name="scope" value="${escapeHtml(scope)}" checked> ${escapeHtml(description)}</label>`;
    })
    .join("\n");
  const clientDomain = details.clientDomain
    ? `Published by <strong>${escapeHtml(details.clientDomain)}</strong>.`
    : "This client registered itself; its name is not verified.";
  const loopbackWarning = details.redirectIsLoopback
    ? "<p class=warning>This sends access to an app on your computer. Continue only if you started this sign-in.</p>"
    : "";
  const action = new URL(requestUrl);
  const escapedHandle = escapeHtml(handle);

  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Connect ${escapeHtml(details.clientName)} to SprintJam</title>
<style>body{font:16px/1.5 system-ui,sans-serif;background:#f5f7fb;color:#18202d;margin:0;padding:40px 16px}.card{max-width:520px;margin:auto;background:white;border:1px solid #dfe4ed;border-radius:16px;padding:28px;box-shadow:0 12px 40px #192b4b12}h1{font-size:1.5rem;margin-top:0}label{display:block;padding:10px 0}button{border:0;border-radius:9px;padding:11px 16px;font:inherit;font-weight:600;cursor:pointer}.allow{background:#5145e5;color:white}.deny{background:#eef0f5;color:#18202d}.warning{background:#fff4d6;padding:12px;border-radius:8px}</style></head>
<body><main class="card"><h1>Connect ${escapeHtml(details.clientName)} to SprintJam?</h1>
<p>${clientDomain} Access will be sent to <strong>${escapeHtml(details.redirectHost)}</strong>.</p>${loopbackWarning}
<form method="post" action="${escapeHtml(`${action.pathname}${action.search}`)}"><input type="hidden" name="handle" value="${escapedHandle}">
<fieldset><legend>Allow access to:</legend>${scopes}</fieldset>
<p><button class="allow" name="decision" value="approve">Allow</button> <button class="deny" name="decision" value="deny">Deny</button></p></form></main></body></html>`;
}

function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (character) => `&#${character.charCodeAt(0)};`,
  );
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
