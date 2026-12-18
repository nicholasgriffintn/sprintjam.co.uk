import { motion } from "framer-motion";
import {
  ArrowUpRight,
  DoorOpen,
  EyeOff,
  KeyRound,
  ListPlus,
  Radio,
  ScanEye,
  UserCheck,
  Vote,
} from "lucide-react";

import { useSessionActions } from "@/context/SessionContext";
import { Footer } from "@/components/layout/Footer";
import { PageSection } from "@/components/layout/PageBackground";
import { MarketingCardHeading } from "@/components/marketing/MarketingCardHeading";
import { McpConversationPreview } from "@/components/mcp/McpConversationPreview";
import { CopyField } from "@/components/ui/CopyField";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { useAppNavigation } from "@/hooks/useAppNavigation";
import { SITE_NAME } from "@/constants";
import { getMcpEndpointUrl } from "@/lib/mcp";
import { createMeta } from "@/utils/route-meta";

export const meta = createMeta("integrationsMcp");

const capabilities = [
  {
    title: "Create and join rooms",
    description:
      "Spin up a room for the next session or join one your team already has open. Protected rooms still need their passcode.",
    icon: DoorOpen,
    tools: ["create_room", "join_room"],
  },
  {
    title: "Shape the ticket queue",
    description:
      "Hand over a list from a doc or chat and let your assistant queue, edit, and order tickets before the session starts.",
    icon: ListPlus,
    tools: ["add_ticket", "update_ticket", "delete_ticket", "select_ticket"],
  },
  {
    title: "Run the voting round",
    description:
      "Cast your vote, reveal, or reset the round, subject to the room's voting and moderator settings.",
    icon: Vote,
    tools: ["cast_vote", "reveal_votes", "reset_votes"],
  },
  {
    title: "Read the room",
    description:
      "Summarise who is here, what is queued, and how the last round landed without leaving your assistant.",
    icon: ScanEye,
    tools: ["get_room_state"],
  },
];

const steps = [
  {
    title: "Add the server",
    detail:
      "Add SprintJam as a remote MCP server or custom connector in your client using the URL below.",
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

const examplePrompts = [
  "Create a planning room called Sprint 42 refinement and add these five stories to the queue.",
  "Join room 7KQ2X and tell me which tickets are still pending.",
  "Reveal the votes in room 7KQ2X and summarise where the team disagrees.",
];

const securityHighlights = [
  {
    title: "OAuth 2.1 with your consent",
    detail: `Sign in with your ${SITE_NAME} account and choose what the assistant can do. Read access is required, write access is your call.`,
    icon: KeyRound,
  },
  {
    title: "Acts as you, within room rules",
    detail:
      "Tools run as the signed-in user, who must join a room before reading or changing it. Moderator and queue settings still apply.",
    icon: UserCheck,
  },
  {
    title: "Hidden votes stay hidden",
    detail:
      "Room state never includes vote values until the room reveals them, so your assistant cannot anchor the team.",
    icon: EyeOff,
  },
  {
    title: "One live room for everyone",
    detail:
      "Changes go through the same room state as every participant, so the team sees them the moment they happen.",
    icon: Radio,
  },
];

const McpIntegrationRoute = () => {
  const { startCreateFlow, startJoinFlow } = useSessionActions();
  const navigateTo = useAppNavigation();

  return (
    <PageSection maxWidth="xl">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="space-y-14 lg:space-y-16"
      >
        <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div className="space-y-4 text-left">
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-brand-600">
              MCP server
            </p>
            <h1 className="text-4xl font-semibold leading-tight text-slate-900 dark:text-white sm:text-5xl">
              Run planning poker from your AI assistant
            </h1>
            <p className="text-lg text-slate-600 dark:text-slate-300">
              Connect Claude, Cursor, or any client that speaks the Model
              Context Protocol. Prepare rooms, queue tickets, and run voting
              rounds in plain language while your team follows along live.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-brand-500 to-indigo-500 px-5 py-3 text-sm font-semibold text-white shadow-floating transition hover:from-brand-600 hover:to-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
                onClick={() => startCreateFlow()}
              >
                Create a room
              </button>
              <button
                type="button"
                className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700 transition hover:translate-x-1 dark:text-brand-200"
                onClick={() => navigateTo("integrations")}
              >
                View all integrations
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="relative">
            <div className="pointer-events-none absolute inset-[-18px] -z-10 rounded-[1.9rem] bg-gradient-to-br from-violet-500/20 via-brand-500/18 to-indigo-500/18 blur-3xl" />
            <McpConversationPreview className="p-5" />
          </div>
        </div>

        <section className="space-y-4">
          <div className="text-left">
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-brand-600">
              Get connected
            </p>
            <h2 className="text-2xl font-semibold text-slate-900 dark:text-white">
              Three steps from your client to the room
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {steps.map(({ title, detail }, index) => (
              <SurfaceCard key={title} className="h-full text-left">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-50 text-sm font-semibold text-brand-700 ring-1 ring-brand-100 dark:bg-brand-500/10 dark:text-brand-200 dark:ring-brand-300/30">
                    {index + 1}
                  </div>
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                    {title}
                  </h3>
                </div>
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                  {detail}
                </p>
              </SurfaceCard>
            ))}
          </div>
          <SurfaceCard variant="subtle" className="text-left">
            <div className="grid gap-4 md:grid-cols-[1.4fr_1fr] md:items-end">
              <CopyField
                label="Server URL"
                value={getMcpEndpointUrl()}
                copyLabel="Copy MCP server URL"
                successMessage="Server URL copied"
                errorMessage="Couldn't copy server URL"
                monospace
              />
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Streamable HTTP transport with OAuth. No API keys to manage.
              </p>
            </div>
          </SurfaceCard>
        </section>

        <section className="space-y-4">
          <div className="text-left">
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-brand-600">
              What it can do
            </p>
            <h2 className="text-2xl font-semibold text-slate-900 dark:text-white">
              The busywork around estimation, handled
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {capabilities.map(({ title, description, icon: Icon, tools }) => (
              <SurfaceCard
                key={title}
                className="flex h-full flex-col text-left"
              >
                <MarketingCardHeading icon={<Icon />} size="lg" tone="violet">
                  {title}
                </MarketingCardHeading>
                <p className="mt-2 flex-1 text-sm text-slate-600 dark:text-slate-300">
                  {description}
                </p>
                <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Tools">
                  {tools.map((tool) => (
                    <li
                      key={tool}
                      className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-600 dark:bg-white/5 dark:text-slate-300"
                    >
                      {tool}
                    </li>
                  ))}
                </ul>
              </SurfaceCard>
            ))}
          </div>
        </section>

        <section className="space-y-4">
          <div className="text-left">
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-brand-600">
              Try asking
            </p>
            <h2 className="text-2xl font-semibold text-slate-900 dark:text-white">
              Prompts that work well
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {examplePrompts.map((prompt) => (
              <SurfaceCard
                key={prompt}
                variant="subtle"
                className="h-full text-left"
              >
                <p className="text-sm text-slate-700 dark:text-slate-200">
                  &ldquo;{prompt}&rdquo;
                </p>
              </SurfaceCard>
            ))}
          </div>
        </section>

        <section className="space-y-4">
          <div className="text-left">
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-brand-600">
              Security
            </p>
            <h2 className="text-2xl font-semibold text-slate-900 dark:text-white">
              Your assistant gets your access, never more
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {securityHighlights.map(({ title, detail, icon: Icon }) => (
              <SurfaceCard key={title} className="h-full text-left">
                <MarketingCardHeading icon={<Icon />} size="lg">
                  {title}
                </MarketingCardHeading>
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                  {detail}
                </p>
              </SurfaceCard>
            ))}
          </div>
        </section>

        <SurfaceCard className="text-left">
          <div className="grid gap-4 md:grid-cols-[1.5fr_auto] md:items-center">
            <div className="space-y-2">
              <p className="text-sm font-semibold uppercase tracking-[0.25em] text-brand-600">
                Already in a room?
              </p>
              <h3 className="text-2xl font-semibold text-slate-900 dark:text-white">
                Bring your assistant into the session
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Give your assistant the room code from the header. Tickets it
                adds are labelled Assistant in the queue, so the team always
                knows where they came from.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 md:justify-end">
              <button
                type="button"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-brand-500 to-indigo-500 px-5 py-3 text-sm font-semibold text-white shadow-floating transition hover:from-brand-600 hover:to-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
                onClick={() => startCreateFlow()}
              >
                Start a room
              </button>
              <button
                type="button"
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200/70 bg-white px-5 py-3 text-sm font-semibold text-slate-900 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-200 hover:text-brand-700 dark:border-white/10 dark:bg-white/5 dark:text-white dark:hover:border-brand-300/60"
                onClick={startJoinFlow}
              >
                Join with code
              </button>
            </div>
          </div>
        </SurfaceCard>

        <Footer priorityLinksOnly={false} />
      </motion.div>
    </PageSection>
  );
};

export default McpIntegrationRoute;
