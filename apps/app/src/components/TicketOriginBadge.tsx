import { Bot } from "lucide-react";

import type { TicketQueueItem } from "@/types";
import { cn } from "@/lib/cn";

interface TicketOriginBadgeProps {
  ticket: Pick<TicketQueueItem, "createdVia">;
  compact?: boolean;
}

const ORIGIN_LABEL = "Added by an AI assistant over MCP";

export const TicketOriginBadge = ({
  ticket,
  compact = false,
}: TicketOriginBadgeProps) => {
  if (ticket.createdVia !== "mcp") {
    return null;
  }

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-200",
        compact
          ? "p-1"
          : "gap-1 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide",
      )}
      title={ORIGIN_LABEL}
    >
      <Bot className="h-3 w-3" aria-hidden="true" />
      {compact ? <span className="sr-only">{ORIGIN_LABEL}</span> : "Assistant"}
    </span>
  );
};
