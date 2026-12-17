import type { OAuthHelpers } from "@cloudflare/workers-oauth-provider";
import { MCP_SCOPES, type McpConsent } from "@sprintjam/types";
import { z } from "zod";

import type { McpOAuthUser } from "../controllers/mcp-tools";

const consentScopes = z
  .array(z.enum(MCP_SCOPES))
  .refine((scopes) => scopes.includes("mcp:read"))
  .transform((scopes) => MCP_SCOPES.filter((scope) => scopes.includes(scope)));

export function mcpTokenLifetime({ scope }: { scope: string[] }) {
  if (!scope.includes("offline_access")) return { refreshTokenTTL: 0 };
}

export async function beginMcpConsent(
  request: Request,
  oauth: Pick<
    OAuthHelpers,
    "parseAuthRequest" | "describeConsent" | "beginConsent"
  >,
  email: string,
) {
  const authRequest = await oauth.parseAuthRequest(request);
  const details = await oauth.describeConsent(authRequest);
  const scopes = consentScopes.safeParse(details.scope);
  if (!scopes.success) {
    return new Response(
      "The app must request read access and use supported SprintJam permissions.",
      {
        status: 400,
      },
    );
  }

  const { handle, headers } = await oauth.beginConsent(authRequest);
  return Response.json(
    {
      handle,
      email,
      clientName: details.clientName,
      clientDomain: details.clientDomain,
      redirectHost: details.redirectHost,
      redirectIsLoopback: details.redirectIsLoopback,
      scopes: scopes.data,
    } satisfies McpConsent,
    { headers },
  );
}

export async function submitMcpConsent(
  request: Request,
  oauth: Pick<
    OAuthHelpers,
    "denyConsent" | "approveConsent" | "completeAuthorization"
  >,
  user: McpOAuthUser,
) {
  const form = await request.formData().catch(() => null);
  if (!form)
    return new Response("Invalid connection request.", { status: 400 });
  const handle = form.get("handle");
  if (typeof handle !== "string" || !handle) {
    return new Response("This connection request has expired.", {
      status: 400,
    });
  }

  if (form.get("decision") !== "approve") {
    const { headers } = await oauth.denyConsent(request, handle);
    return new Response(null, { status: 302, headers });
  }

  const scopes = consentScopes.safeParse(form.getAll("scope"));
  if (!scopes.success) {
    return new Response("The selected permissions are invalid.", {
      status: 400,
    });
  }

  const approved = await oauth.approveConsent(request, handle);
  if (scopes.data.some((scope) => !approved.request.scope.includes(scope))) {
    return new Response("The app did not request these permissions.", {
      status: 400,
    });
  }

  const { redirectTo } = await oauth.completeAuthorization({
    request: approved.request,
    userId: String(user.workspaceUserId),
    metadata: { name: user.name, email: user.email },
    scope: scopes.data,
    props: user,
  });
  approved.headers.set("Location", redirectTo);
  return new Response(null, { status: 302, headers: approved.headers });
}
