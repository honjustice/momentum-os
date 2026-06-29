"use client";

import { useState } from "react";
import { CoachBar } from "@/components/ui/CoachBar";
import { EisenhowerMatrix } from "@/components/frameworks/eisenhower/EisenhowerMatrix";
import { SessionTimer } from "@/components/ui/SessionTimer";

export default function ActionDashboard() {
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [coachMessage, setCoachMessage] = useState<string | null>(null);
  // Bumping this forces EisenhowerMatrix's effect to re-fetch after the
  // coach reorders tasks — simplest re-fetch trigger without a global store.
  const [matrixVersion, setMatrixVersion] = useState(0);

  async function launchTask(taskId: string) {
    const res = await fetch("/api/focus-sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "FIVE_SECOND_LAUNCH", taskId, plannedMinutes: 25 }),
    });
    const { session } = await res.json();
    setActiveSessionId(session.id);
  }

  async function completeTask(taskId: string) {
    await fetch(`/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "DONE" }),
    });
    setMatrixVersion((v) => v + 1);
  }

  async function endSession(sessionId: string, interrupted: boolean) {
    await fetch(`/api/focus-sessions/${sessionId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ interrupted }),
    });
    setActiveSessionId(null);
  }

  async function askCoach(message: string) {
    const res = await fetch("/api/ai/coach/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message }),
    });
    const result = await res.json();
    setCoachMessage(result.messageToUser ?? "I couldn't process that — try rephrasing.");
    if (result.reorderedTasks?.length) setMatrixVersion((v) => v + 1);
  }

  return (
    <div className="max-w-3xl">
      <p className="mb-1 text-[13px] text-[var(--text-secondary)]">Good morning</p>
      <CoachBar onSend={askCoach} />
      {coachMessage && (
        <p className="mb-5 rounded-md bg-[var(--surface-1)] p-3 text-[13px]">{coachMessage}</p>
      )}

      <div className="grid grid-cols-[1.3fr_1fr] gap-4">
        <div>
          <p className="mb-2 text-[13px] text-[var(--text-secondary)]">Eisenhower matrix</p>
          <EisenhowerMatrix key={matrixVersion} onLaunch={launchTask} onComplete={completeTask} />
        </div>

        <div>
          <p className="mb-2 text-[13px] text-[var(--text-secondary)]">Today</p>
          {activeSessionId ? (
            <SessionTimer sessionId={activeSessionId} plannedMinutes={25} onEnd={endSession} />
          ) : (
            <p className="rounded-lg bg-[var(--surface-1)] p-4 text-[13px] text-[var(--text-muted)]">
              Launch a task to start a focus session.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
