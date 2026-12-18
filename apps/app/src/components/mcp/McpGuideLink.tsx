import type { ReactNode } from "react";

import { getPathFromScreen } from "@/config/routes";
import { cn } from "@/lib/cn";

interface McpGuideLinkProps {
  children: ReactNode;
  className?: string;
}

export function McpGuideLink({ children, className }: McpGuideLinkProps) {
  return (
    <a
      href={getPathFromScreen("integrationsMcp")}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "font-semibold text-brand-700 underline decoration-brand-300 underline-offset-2 hover:text-brand-600 dark:text-brand-200 dark:decoration-brand-400/50",
        className,
      )}
    >
      {children}
    </a>
  );
}
