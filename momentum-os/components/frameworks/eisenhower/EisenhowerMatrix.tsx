"use client";

import { useEffect, useState } from "react";
import { FrameworkCard } from "@/components/ui/FrameworkCard";
import { TaskPill } from "@/components/ui/TaskPill";

interface MatrixTask {
  id: string;
  title: string;
}

interface Matrix {
  doNow: MatrixTask[];
  schedule: MatrixTask[];
  delegate: MatrixTask[];
  eliminate: MatrixTask[];
}

const QUADRANTS: Array<{ key: keyof Matrix; label: string; color: string }> = [
  { key: "doNow", label: "Do now", color: "#993C1D" },
  { key: "schedule", label: "Schedule", color: "#0F6E56" },
  { key: "delegate", label: "Delegate", color: "#854F0B" },
  { key: "eliminate", label: "Eliminate", color: "#5F5E5A" },
];

export function EisenhowerMatrix({
  onLaunch,
  onComplete,
}: {
  onLaunch: (taskId: string) => void;
  onComplete: (taskId: string) => void;
}) {
  const [matrix, setMatrix] = useState<Matrix | null>(null);

  useEffect(() => {
    fetch("/api/tasks/matrix")
      .then((r) => r.json())
      .then((data) => setMatrix(data.matrix))
      .catch(() => setMatrix(null));
  }, []);

  if (!matrix) {
    return <p className="text-sm text-[var(--text-muted)]">Loading your matrix…</p>;
  }

  return (
    <div className="grid grid-cols-2 gap-2.5">
      {QUADRANTS.map(({ key, label, color }) => (
        <FrameworkCard key={key} label={label} accentColor={color}>
          {matrix[key].length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">Nothing here</p>
          ) : (
            matrix[key].map((task) => (
              <TaskPill
                key={task.id}
                id={task.id}
                title={task.title}
                onLaunch={onLaunch}
                onComplete={onComplete}
              />
            ))
          )}
        </FrameworkCard>
      ))}
    </div>
  );
}
