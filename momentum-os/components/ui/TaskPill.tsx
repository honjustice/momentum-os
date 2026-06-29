"use client";

interface TaskPillProps {
  id: string;
  title: string;
  onComplete?: (id: string) => void;
  onLaunch?: (id: string) => void;
}

/**
 * The single shared building block for showing a task. Every framework
 * surface (matrix quadrant, today panel, focus session picker) renders
 * tasks through this component so visual and interaction changes only
 * ever need to happen in one place.
 */
export function TaskPill({ id, title, onComplete, onLaunch }: TaskPillProps) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 text-[13px]">
      <span className="truncate">{title}</span>
      <div className="flex shrink-0 items-center gap-1">
        {onLaunch && (
          <button
            type="button"
            aria-label={`Launch ${title}`}
            onClick={() => onLaunch(id)}
            className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--surface-1)]"
          >
            <i className="ti ti-player-play text-[14px]" aria-hidden="true" />
          </button>
        )}
        {onComplete && (
          <button
            type="button"
            aria-label={`Complete ${title}`}
            onClick={() => onComplete(id)}
            className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--surface-1)]"
          >
            <i className="ti ti-check text-[14px]" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
