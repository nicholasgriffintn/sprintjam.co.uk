import type { McpConsent } from "@sprintjam/types";
import { renderToStaticMarkup } from "react-dom/server";

import { McpConsentForm } from "@/components/auth/McpConsentForm";
import { Logo } from "@/components/Logo";
import {
  PageBackground,
  PageSection,
} from "@/components/layout/PageBackground";
import { ThemeScript } from "@/components/layout/ThemeScript";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import stylesheet from "@/index.css?url";

export async function renderMcpAuthorization(response: Response) {
  const isConsent =
    response.status === 200 &&
    response.headers.get("Content-Type")?.startsWith("application/json");
  if (!isConsent && response.status !== 400 && response.status !== 429)
    return response;

  const nonce = crypto.randomUUID();
  const headers = new Headers(response.headers);
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.set("Cache-Control", "no-store");
  headers.set("Referrer-Policy", "no-referrer");
  headers.set("X-Frame-Options", "DENY");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set(
    "Content-Security-Policy",
    `default-src 'none'; frame-ancestors 'none'; base-uri 'none'; img-src 'self'; style-src 'self'; script-src 'nonce-${nonce}'`,
  );

  const content = isConsent ? (
    <McpConsentForm consent={await response.json<McpConsent>()} />
  ) : (
    <div className="space-y-3 text-center">
      <h1 className="text-2xl font-semibold">Couldn’t connect the app</h1>
      <p className="text-slate-600 dark:text-slate-300">
        {response.status === 429
          ? "Too many connection attempts. Wait a moment before trying again."
          : await response.text()}
      </p>
      <p>Return to the app and start a new connection.</p>
    </div>
  );

  const html = renderToStaticMarkup(
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex, nofollow" />
        <title>Connect an app · SprintJam</title>
        <link rel="icon" href="/favicon-32x32.png" />
        <link rel="stylesheet" href={stylesheet} />
        <ThemeScript nonce={nonce} />
      </head>
      <body>
        <PageBackground variant="compact">
          <main className="my-auto">
            <PageSection
              align="start"
              maxWidth="sm"
              padded={false}
              className="space-y-4 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-10"
            >
              <Logo className="justify-center" />
              <SurfaceCard className="[overflow-wrap:anywhere]">
                {content}
              </SurfaceCard>
            </PageSection>
          </main>
        </PageBackground>
      </body>
    </html>,
  );

  return new Response(`<!doctype html>${html}`, {
    status: response.status,
    headers,
  });
}
