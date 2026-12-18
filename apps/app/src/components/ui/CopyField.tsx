import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";
import { copyText } from "@/lib/clipboard";
import { cn } from "@/lib/cn";

interface CopyFieldProps {
  label: string;
  value: string;
  copyLabel: string;
  successMessage: string;
  errorMessage: string;
  monospace?: boolean;
  className?: string;
}

const COPIED_STATE_MS = 2000;

export function CopyField({
  label,
  value,
  copyLabel,
  successMessage,
  errorMessage,
  monospace = false,
  className,
}: CopyFieldProps) {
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
    <div className={cn("space-y-1.5", className)}>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
        {label}
      </p>
      <div className="flex items-start gap-2 rounded-xl border border-slate-200/80 bg-white/80 py-1.5 pl-3 pr-1.5 dark:border-white/10 dark:bg-slate-900/60">
        <p
          className={cn(
            "min-w-0 flex-1 select-all break-words py-1 text-sm text-slate-900 dark:text-white",
            monospace && "font-mono text-[13px]",
          )}
        >
          {value}
        </p>
        <Button
          type="button"
          variant="unstyled"
          onClick={handleCopy}
          aria-label={copyLabel}
          className="shrink-0 rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
        >
          {copied ? (
            <Check className="h-4 w-4 text-emerald-500" aria-hidden="true" />
          ) : (
            <Copy className="h-4 w-4" aria-hidden="true" />
          )}
        </Button>
      </div>
    </div>
  );
}
