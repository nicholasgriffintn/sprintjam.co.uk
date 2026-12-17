import type { McpConsent, McpScope } from "@sprintjam/types";
import { Clock3, Eye, PencilLine, type LucideIcon } from "lucide-react";

import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

const permissions: Record<
  McpScope,
  { title: string; description: string; icon: LucideIcon }
> = {
  "mcp:read": {
    title: "View rooms",
    description: "See settings, participants, tickets and revealed votes.",
    icon: Eye,
  },
  "mcp:write": {
    title: "Manage rooms and votes",
    description:
      "Create or join rooms, edit or delete tickets, and cast, reveal or reset votes.",
    icon: PencilLine,
  },
  offline_access: {
    title: "Stay connected",
    description: "Renew access when you’re away from SprintJam.",
    icon: Clock3,
  },
};

function PermissionRow({ scope }: { scope: McpScope }) {
  const { title, description, icon: Icon } = permissions[scope];
  const details = (
    <>
      <Icon
        aria-hidden="true"
        className="mt-0.5 size-5 shrink-0 text-brand-600 dark:text-brand-300"
      />
      <span className="flex-1">
        <span className="block font-semibold">{title}</span>
        <span className="mt-0.5 block text-slate-600 dark:text-slate-300">
          {description}
        </span>
      </span>
    </>
  );

  if (scope === "mcp:read") {
    return (
      <div className="flex items-start gap-3 py-3">
        {details}
        <Badge size="sm">Required</Badge>
        <input type="hidden" name="scope" value={scope} />
      </div>
    );
  }

  return (
    <label className="flex cursor-pointer items-start gap-3 py-3">
      {details}
      <input
        type="checkbox"
        name="scope"
        value={scope}
        defaultChecked
        className="mt-0.5 size-5 shrink-0 cursor-pointer accent-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 dark:accent-brand-500"
      />
    </label>
  );
}

export function McpConsentForm({ consent }: { consent: McpConsent }) {
  const {
    handle,
    email,
    clientName,
    clientDomain,
    redirectHost,
    redirectIsLoopback,
    scopes,
  } = consent;
  return (
    <form method="post" className="space-y-4 sm:space-y-5">
      <input type="hidden" name="handle" value={handle} />
      <header className="space-y-2 text-center">
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
          Connect <bdi>{clientName}</bdi> to SprintJam?
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Signed in as{" "}
          <strong className="font-medium text-slate-900 dark:text-white">
            <bdi>{email}</bdi>
          </strong>
        </p>
      </header>

      <div className="space-y-3 text-sm">
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 rounded-2xl bg-slate-100/80 p-4 dark:bg-slate-800/70">
          <dt className="text-slate-600 dark:text-slate-300">Publisher</dt>
          <dd className="text-right font-semibold">
            {clientDomain ? <bdi>{clientDomain}</bdi> : "Unverified"}
          </dd>
          <dt className="text-slate-600 dark:text-slate-300">Returns to</dt>
          <dd className="text-right font-semibold">
            <bdi>{redirectHost}</bdi>
          </dd>
        </dl>
        {(!clientDomain || redirectIsLoopback) && (
          <Alert variant="warning">
            {!clientDomain && "This app’s name is unverified. "}
            {redirectIsLoopback
              ? "Only continue if you started this request in an app on this computer."
              : "Only continue if you recognise and trust this app."}
          </Alert>
        )}
      </div>

      <fieldset className="min-w-0">
        <legend className="font-semibold">Requested permissions</legend>
        <div className="divide-y divide-slate-200/80 text-sm dark:divide-white/10">
          {scopes.map((scope) => (
            <PermissionRow key={scope} scope={scope} />
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <Button type="submit" name="decision" value="deny" variant="secondary">
          Deny
        </Button>
        <Button type="submit" name="decision" value="approve">
          Allow access
        </Button>
      </div>
    </form>
  );
}
