import { describe, expect, it, vi } from "vitest";

import {
  beginMcpConsent,
  mcpTokenLifetime,
  submitMcpConsent,
} from "./mcp-consent";

const user = { workspaceUserId: 42, name: "Alex", email: "alex@example.org" };
const request = {
  clientId: "client",
  redirectUri: "https://app.example/callback",
  scope: ["mcp:read", "mcp:write"],
  responseType: "code",
  state: "original-state",
};

function submit(decision: string, ...scopes: string[]) {
  const body = new URLSearchParams({ decision, handle: "handle" });
  for (const scope of scopes) body.append("scope", scope);
  const post = new Request("https://sprintjam.co.uk/authorize", {
    method: "POST",
    body,
  });
  const denied = request.redirectUri + "?error=access_denied";
  const oauth = {
    approveConsent: vi.fn(async () => ({ request, headers: new Headers() })),
    denyConsent: vi.fn(async () => ({
      request,
      redirectTo: denied,
      headers: new Headers({ Location: denied }),
    })),
    completeAuthorization: vi.fn(async () => ({
      redirectTo: request.redirectUri,
    })),
  };
  return { oauth, response: submitMcpConsent(post, oauth, user) };
}

describe("MCP permission decisions", () => {
  it("sends the page only the consent details and the browser binding", async () => {
    const cookie = "consent=binding; Secure; HttpOnly";
    const response = await beginMcpConsent(
      new Request("https://sprintjam.co.uk/authorize"),
      {
        parseAuthRequest: async () => request,
        describeConsent: async () => ({
          ...request,
          clientName: "Planning app",
          logoUri: "https://app.example/tracker.png",
          redirectHost: "app.example",
          redirectIsLoopback: false,
          scope: ["mcp:write", "mcp:read", "mcp:write"],
        }),
        beginConsent: async () => ({
          handle: "handle",
          headers: new Headers({ "Set-Cookie": cookie }),
        }),
      },
      user.email,
    );

    expect(response.headers.get("Set-Cookie")).toBe(cookie);
    expect(await response.json()).toEqual({
      handle: "handle",
      email: user.email,
      clientName: "Planning app",
      redirectHost: "app.example",
      redirectIsLoopback: false,
      scopes: ["mcp:read", "mcp:write"],
    });
  });

  it("grants only the selected permissions and redirects to the client", async () => {
    const { oauth, response } = submit("approve", "mcp:read");
    const result = await response;
    expect(result.status).toBe(302);
    expect(result.headers.get("Location")).toBe(request.redirectUri);
    expect(oauth.completeAuthorization).toHaveBeenCalledWith(
      expect.objectContaining({ scope: ["mcp:read"], userId: "42" }),
    );
  });

  it.each([
    { scopes: ["mcp:write"] },
    { scopes: ["mcp:read", "unsupported"] },
    { scopes: ["mcp:read", "offline_access"] },
  ])("rejects invalid or unrequested scopes $scopes", async ({ scopes }) => {
    const { oauth, response } = submit("approve", ...scopes);
    expect((await response).status).toBe(400);
    expect(oauth.completeAuthorization).not.toHaveBeenCalled();
  });

  it("denies without requiring any selected permissions", async () => {
    const { oauth, response } = submit("deny");
    const result = await response;
    expect(result.status).toBe(302);
    expect(result.headers.get("Location")).toContain("error=access_denied");
    expect(oauth.approveConsent).not.toHaveBeenCalled();
    expect(oauth.completeAuthorization).not.toHaveBeenCalled();
  });

  it("prevents refresh tokens without offline consent", () => {
    expect(mcpTokenLifetime({ scope: ["mcp:read"] })).toEqual({
      refreshTokenTTL: 0,
    });
    expect(
      mcpTokenLifetime({ scope: ["mcp:read", "offline_access"] }),
    ).toBeUndefined();
  });
});
