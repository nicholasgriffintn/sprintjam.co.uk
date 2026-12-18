import { Bot } from "lucide-react";

const tickets = [
  { id: "SPRT-142", title: "Strudel toggle", source: "Linear", points: 5 },
  { id: "SPRT-143", title: "Passcode rules", source: "Jira", points: 3 },
  {
    id: "SPRT-147",
    title: "Queue edge cases",
    source: "Assistant",
    points: 8,
  },
] as const;

export function BacklogQueuePreview() {
  return (
    <div className="rounded-xl border border-slate-300/60 bg-slate-900 p-3 text-white shadow-lg ring-1 ring-black/5 dark:border-white/10 dark:bg-black/30 dark:shadow-none dark:ring-white/5">
      <div className="flex items-center justify-between text-[11px] text-slate-200">
        <span>Ticket queue</span>
        <span>Sync ready</span>
      </div>
      <ul className="mt-2 space-y-2 text-xs">
        {tickets.map(({ id, title, source, points }) => (
          <li
            key={id}
            className="flex items-center justify-between gap-3 rounded-lg bg-white/5 px-3 py-2"
          >
            <span className="min-w-0 space-y-0.5">
              <span className="block truncate">
                {id} {title}
              </span>
              {source === "Assistant" ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-violet-200">
                  <Bot className="h-3 w-3" aria-hidden="true" />
                  Added by assistant
                </span>
              ) : (
                <span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  From {source}
                </span>
              )}
            </span>
            <span className="shrink-0 rounded-full bg-brand-500/30 px-2 py-0.5 font-semibold text-brand-100">
              {points} pts
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
