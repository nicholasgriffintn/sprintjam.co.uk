import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";
import { copyText } from "@/lib/clipboard";
import { cn } from "@/lib/cn";

interface CopyChipProps {
  value: string;
  copyLabel: string;
  successMessage: string;
  errorMessage: string;
  className?: string;
}

const COPIED_STATE_MS = 2000;

export function CopyChip({
  value,
  copyLabel,
  successMessage,
  errorMessage,
  className,
}: CopyChipProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) {
      return;
    }
    const timeout = window.setTimeout(() => setCopied(false), COPIED_STATE_MS);
    return () => window.clearTimeout(timeout);
  }, [copied]);

  const handleCopy = async () => {
    try {
      await copyText(value);
      setCopied(true);
      toast.success(successMessage);
    } catch (error) {
      console.error("Failed to copy text:", error);
      toast.error(errorMessage);
    }
  };

  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-1 rounded-md bg-slate-100 py-0.5 pl-2 pr-0.5 font-mono text-xs text-slate-700 dark:bg-white/5 dark:text-slate-200",
        className,
      )}
    >
      <span className="min-w-0 select-all truncate">{value}</span>
      <Button
        type="button"
        variant="unstyled"
        onClick={handleCopy}
        aria-label={copyLabel}
        className="shrink-0 rounded p-1 text-slate-500 transition hover:bg-slate-200 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
      >
        {copied ? (
          <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
        ) : (
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
        )}
      </Button>
    </span>
  );
}
