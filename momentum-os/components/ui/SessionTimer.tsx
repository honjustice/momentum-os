"use client";

import { useEffect, useState } from "react";

interface SessionTimerProps {
  sessionId: string;
  plannedMinutes: number;
  onEnd: (sessionId: string, interrupted: boolean) => void;
}

export function SessionTimer({ sessionId, plannedMinutes, onEnd }: SessionTimerProps) {
  const [secondsLeft, setSecondsLeft] = useState(plannedMinutes * 60);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || secondsLeft <= 0) return;
    const interval = setInterval(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearInterval(interval);
  }, [paused, secondsLeft]);

  useEffect(() => {
    if (secondsLeft === 0) onEnd(sessionId, false);
  }, [secondsLeft, sessionId, onEnd]);

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;

  return (
    <div className="rounded-lg bg-[var(--surface-1)] p-4">
      <p className="mb-1 text-xs text-[var(--text-muted)]">Focus session</p>
      <p className="mb-2 text-2xl font-medium">
        {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
      </p>
      <button
        type="button"
        onClick={() => {
          if (paused) {
            setPaused(false);
          } else {
            setPaused(true);
          }
        }}
        className="w-full rounded border-[0.5px] border-[var(--border-strong)] py-1.5 text-[13px]"
      >
        <i
          className={`ti ${paused ? "ti-player-play" : "ti-player-pause"} mr-1 text-[14px] align-[-2px]`}
          aria-hidden="true"
        />
        {paused ? "Resume" : "Pause"}
      </button>
    </div>
  );
}
