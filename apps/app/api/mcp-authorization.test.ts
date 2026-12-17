import type { McpConsent } from "@sprintjam/types";
import { describe, expect, it } from "vitest";

import { renderMcpAuthorization } from "./mcp-authorization";

const consent: McpConsent = {
  handle: "consent-handle",
  email: "alex@example.org",
  clientName: "Desktop app",
  redirectHost: "127.0.0.1",
  redirectIsLoopback: true,
  scopes: ["mcp:read", "mcp:write"],
};

describe("MCP authorisation page", () => {
  it("keeps the binding cookie and renders only requested permissions in a native form", async () => {
    const cookie = "consent=binding; Secure; HttpOnly";
    const response = await renderMcpAuthorization(
      Response.json(consent, { headers: { "Set-Cookie": cookie } }),
    );
    const html = await response.text();

    expect(response.headers.get("Set-Cookie")).toBe(cookie);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(response.headers.get("Content-Security-Policy")).toContain(
      "frame-ancestors 'none'",
    );
    expect(html).toContain(consent.email);
    expect(html).toContain(consent.redirectHost);
    expect(html).toContain("unverified");
    expect(html).toContain("on this computer");
    expect(html).toContain('method="post"');
    expect(html).toMatch(/<input type="hidden"[^>]+value="mcp:read"/);
    expect(html).toMatch(/<input type="checkbox"[^>]+value="mcp:write"/);
    expect(html).not.toContain("offline_access");
    expect(html).toContain('value="approve"');
    expect(html).toContain('value="deny"');
  });

  it("escapes client metadata and shows the publisher without local app warnings", async () => {
    const response = await renderMcpAuthorization(
      Response.json({
        ...consent,
        clientName: "<script>alert(1)</script>",
        clientDomain: "publisher.example",
        redirectHost: "app.example",
        redirectIsLoopback: false,
      }),
    );
    const html = await response.text();
    expect(html).toContain("&lt;script&gt;");
    expect(html).not.toContain("<script>alert");
    expect(html).toContain("publisher.example");
    expect(html).not.toContain("unverified");
    expect(html).not.toContain("on this computer");
  });

  it("passes redirects through and never offers approval for expired requests", async () => {
    const login = Response.redirect("https://sprintjam.co.uk/auth/login");
    expect(await renderMcpAuthorization(login)).toBe(login);

    const expired = await renderMcpAuthorization(
      new Response("Request expired", { status: 400 }),
    );
    const html = await expired.text();
    expect(expired.status).toBe(400);
    expect(html).toContain("Request expired");
    expect(html).not.toContain("<form");
  });
});
