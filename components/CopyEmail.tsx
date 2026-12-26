"use client";

import { useEffect, useRef, useState } from "react";
import { trackEvent } from "@/lib/analytics";

export function CopyEmail({ address }: { address: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "manual">("idle");
  const fallback = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (status === "manual") {
      fallback.current?.focus();
      fallback.current?.select();
    }
    if (status !== "copied") return;
    const reset = window.setTimeout(() => setStatus("idle"), 2400);
    return () => window.clearTimeout(reset);
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(address);
      setStatus("copied");
      trackEvent("email_copy");
    } catch {
      setStatus("manual");
    }
  }

  return (
    <span className="copy-email contents">
      <button
        type="button"
        onClick={copy}
        aria-label={`Copy ${address}`}
        className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-[var(--border)] px-2 text-xs text-[var(--text-mid)] hover:border-[var(--amber)] hover:text-[var(--amber)]"
      >
        <svg aria-hidden width="14" height="14" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="1.6" fill="none">
          {status === "copied" ? <path d="m3 10 5 5 9-10" /> : (
            <>
              <rect x="7" y="7" width="11" height="11" rx="2" />
              <path d="M13 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h1" />
            </>
          )}
        </svg>
        {status === "copied" ? "Copied" : "Copy"}
      </button>
      <span aria-live="polite" className={status === "manual" ? "basis-full text-xs" : "sr-only"}>
        {status === "copied" && `Copied ${address}`}
        {status === "manual" && "Use your device’s Copy command on the selected address."}
      </span>
      {status === "manual" && (
        <input ref={fallback} readOnly value={address} aria-label="Address to copy"
          className="w-full rounded border border-[var(--border)] bg-[var(--bg)] p-2" />
      )}
    </span>
  );
}
