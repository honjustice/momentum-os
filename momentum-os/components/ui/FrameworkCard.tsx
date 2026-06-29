import { ReactNode } from "react";

interface FrameworkCardProps {
  label: string;
  accentColor?: string; // e.g. "#993C1D" — pass a Phase 3 ramp's 800 stop
  children: ReactNode;
}

export function FrameworkCard({ label, accentColor, children }: FrameworkCardProps) {
  return (
    <div className="rounded-lg bg-[var(--surface-1)] p-2.5">
      <p
        className="mb-2 text-xs font-medium"
        style={{ color: accentColor ?? "var(--text-secondary)" }}
      >
        {label}
      </p>
      <div className="flex flex-col gap-1.5">{children}</div>
    </div>
  );
}
