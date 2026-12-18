import { Bot } from "lucide-react";

import type { TicketQueueItem } from "@/types";

interface TicketOriginBadgeProps {
  ticket: Pick<TicketQueueItem, "createdVia">;
}

export const TicketOriginBadge = ({ ticket }: TicketOriginBadgeProps) => {
  if (ticket.createdVia !== "mcp") {
    return null;
  }

  return (
    <span
      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-violet-700 dark:bg-violet-900/40 dark:text-violet-200"
      title="Added by an AI assistant over MCP"
    >
      <Bot className="h-3 w-3" aria-hidden="true" />
      Assistant
    </span>
  );
};
