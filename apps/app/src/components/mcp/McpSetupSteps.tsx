import type { ReactNode } from "react";

import { CopyChip } from "@/components/ui/CopyChip";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { SITE_NAME } from "@/constants";
import { getMcpEndpointUrl } from "@/lib/mcp";

const steps: Array<{ title: string; detail: ReactNode }> = [
  {
    title: "Add the server",
    detail: (
      <>
        Add{" "}
        <CopyChip
          className="align-middle"
          value={getMcpEndpointUrl()}
          copyLabel="Copy MCP server URL"
          successMessage="Server URL copied"
          errorMessage="Couldn't copy server URL"
        />{" "}
        to your client as a remote MCP server or custom connector.
      </>
    ),
  },
  {
    title: "Sign in and approve",
    detail: `Your client opens ${SITE_NAME} so you can sign in, review the access it is asking for, and approve.`,
  },
  {
    title: "Ask in plain language",
    detail:
      "Mention a room code or ask for a new room. Your assistant picks the right tools.",
  },
];

export function McpSetupSteps() {
  return (
    <ol className="grid gap-4 md:grid-cols-3">
      {steps.map(({ title, detail }, index) => (
        <li key={title}>
          <SurfaceCard className="h-full text-left">
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-semibold text-brand-700 ring-1 ring-brand-100 dark:bg-brand-500/10 dark:text-brand-200 dark:ring-brand-300/30">
                {index + 1}
              </span>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                {title}
              </h3>
            </div>
            <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">
              {detail}
            </p>
          </SurfaceCard>
        </li>
      ))}
    </ol>
  );
}
