"use client";

import { useState } from "react";

interface CoachBarProps {
  onSend: (message: string) => Promise<void> | void;
}

export function CoachBar({ onSend }: CoachBarProps) {
  const [value, setValue] = useState("");
  const [sending, setSending] = useState(false);

  async function handleSend() {
    if (!value.trim() || sending) return;
    setSending(true);
    try {
      await onSend(value.trim());
      setValue("");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="mb-5 flex items-center gap-2 rounded-md border border-[var(--border)] py-0.5 pl-3 pr-1">
      <i className="ti ti-message-circle text-[16px] text-[var(--text-muted)]" aria-hidden="true" />
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && handleSend()}
        placeholder="Tell your coach what's on your mind"
        aria-label="Message your coach"
        className="h-9 flex-1 bg-transparent text-[14px] outline-none"
      />
      <button
        type="button"
        onClick={handleSend}
        disabled={sending}
        className="rounded border-[0.5px] border-[var(--border-strong)] px-3 py-1.5 text-[13px] disabled:opacity-50"
      >
        {sending ? "Thinking…" : "Ask"}
      </button>
    </div>
  );
}
