import { Check } from "lucide-react";

import { cn } from "@/lib/cn";

const toolCalls = [
  { tool: "join_room", detail: "7KQ2X" },
  { tool: "add_ticket", detail: "CHK-210 Guest checkout" },
  { tool: "add_ticket", detail: "CHK-211 Saved cards" },
  { tool: "add_ticket", detail: "CHK-214 Receipt emails" },
  { tool: "select_ticket", detail: "CHK-210" },
] as const;

interface McpConversationPreviewProps {
  className?: string;
}

export function McpConversationPreview({
  className,
}: McpConversationPreviewProps) {
  return (
    <figure
      aria-label="Example of an AI assistant preparing a SprintJam room"
      className={cn(
        "rounded-xl border border-slate-300/60 bg-slate-900 p-4 text-left text-white shadow-lg ring-1 ring-black/5 dark:border-white/10 dark:bg-black/30 dark:shadow-none dark:ring-white/5",
        className,
      )}
    >
      <div className="flex items-center justify-between text-[11px] text-slate-300">
        <span>Your AI assistant</span>
        <span className="flex items-center gap-1.5">
          <span
            className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400"
            aria-hidden="true"
          />
          SprintJam connected
        </span>
      </div>

      <p className="ml-auto mt-3 max-w-[85%] rounded-2xl rounded-br-md bg-brand-500/30 px-3 py-2 text-xs leading-relaxed text-brand-50">
        Add this sprint&apos;s checkout stories to room 7KQ2X and put the first
        one up for voting.
      </p>

      <ul className="mt-3 space-y-1 rounded-lg bg-white/5 px-3 py-2 font-mono text-[11px]">
        {toolCalls.map(({ tool, detail }, index) => (
          <li
            key={`${tool}-${index}`}
            className="flex items-center gap-2 text-slate-300"
          >
            <Check
              className="h-3 w-3 shrink-0 text-emerald-400"
              aria-hidden="true"
            />
            <span className="text-brand-200">{tool}</span>
            <span className="truncate text-slate-400">{detail}</span>
          </li>
        ))}
      </ul>

      <p className="mt-3 max-w-[90%] text-xs leading-relaxed text-slate-200">
        Three tickets are queued and CHK-210 is live in the room. Your team can
        start voting now.
      </p>
    </figure>
  );
}
