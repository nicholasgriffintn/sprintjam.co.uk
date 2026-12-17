import { type ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import {
  Links,
  Meta,
  Scripts,
  ScrollRestoration,
  useLoaderData,
} from "react-router";
import type { LinksFunction, LoaderFunctionArgs } from "react-router";

import { getServerDefaults } from "@sprintjam/utils";

import { AppShell } from "@/components/layout/AppShell";
import { ThemeScript } from "@/components/layout/ThemeScript";
import { SessionProvider } from "@/context/SessionContext";
import { WorkspaceAuthProvider } from "@/context/WorkspaceAuthContext";
import { AppToastProvider } from "@/components/ui";
import { useCurrentRoute } from "@/hooks/useCurrentRoute";
import { queryClient } from "@/lib/query-client";
import { loadInitialWorkspaceAuthProfile } from "@/lib/workspace-loaders";
import { ThemeProvider } from "@/lib/theme-context";
import type { ServerDefaults } from "@/types";

import stylesheet from "./index.css?url";

export const links: LinksFunction = () => [
  { rel: "stylesheet", href: stylesheet },
  { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
  {
    rel: "icon",
    type: "image/png",
    sizes: "32x32",
    href: "/favicon-32x32.png",
  },
  {
    rel: "icon",
    type: "image/png",
    sizes: "16x16",
    href: "/favicon-16x16.png",
  },
  { rel: "manifest", href: "/site.webmanifest" },
];

function loadInitialServerDefaults(): ServerDefaults {
  const defaults = getServerDefaults();

  return {
    ...defaults,
    votingCriteria: defaults.votingCriteria ?? [],
  };
}

export function loader({ request, context }: LoaderFunctionArgs) {
  return {
    initialServerDefaults: loadInitialServerDefaults(),
    initialWorkspaceProfile: loadInitialWorkspaceAuthProfile({
      request,
      context,
    }),
  };
}

export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
        <ThemeScript />
      </head>
      <body>
        <div id="root" className="root">
          {children}
        </div>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  const { initialWorkspaceProfile, initialServerDefaults } =
    useLoaderData<typeof loader>();
  const { screen } = useCurrentRoute();

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AppToastProvider>
          <SessionProvider>
            <WorkspaceAuthProvider initialProfile={initialWorkspaceProfile}>
              <AppShell
                serverDefaults={initialServerDefaults}
                screen={screen}
              />
            </WorkspaceAuthProvider>
          </SessionProvider>
        </AppToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
