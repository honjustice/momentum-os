import { prisma } from "@/lib/db";
import { openai } from "@/lib/openai";

export interface WeeklyReport {
  tasksCompleted: number;
  focusMinutes: number;
  focusSessionCount: number;
  interruptionRate: number; // 0-1
  topQuadrant: string | null; // which Eisenhower quadrant got the most completions
  narrative: string;
}

/**
 * All the numbers here come from plain SQL/JS — no LLM involved. This
 * mirrors the Phase 2.5 principle: procrastination/behavior detection is
 * deterministic math, and the model is reserved for turning that math into
 * something readable, once, at the end.
 */
export async function generateWeeklyReport(userId: string): Promise<WeeklyReport> {
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [completedTasks, sessions] = await Promise.all([
    prisma.task.findMany({
      where: { userId, status: "DONE", completedAt: { gte: weekAgo } },
    }),
    prisma.focusSession.findMany({
      where: { userId, startedAt: { gte: weekAgo }, endedAt: { not: null } },
    }),
  ]);

  const focusMinutes = sessions.reduce((sum, s) => sum + (s.actualMinutes ?? 0), 0);
  const interrupted = sessions.filter((s) => s.interrupted).length;
  const interruptionRate = sessions.length ? interrupted / sessions.length : 0;

  const quadrantCounts: Record<string, number> = {};
  for (const t of completedTasks) {
    const key =
      t.urgency === 2 && t.importance === 2
        ? "Do now"
        : t.urgency === 1 && t.importance === 2
        ? "Schedule"
        : t.urgency === 2 && t.importance === 1
        ? "Delegate"
        : "Eliminate";
    quadrantCounts[key] = (quadrantCounts[key] ?? 0) + 1;
  }
  const topQuadrant =
    Object.entries(quadrantCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

  const stats = {
    tasksCompleted: completedTasks.length,
    focusMinutes,
    focusSessionCount: sessions.length,
    interruptionRate: Math.round(interruptionRate * 100) / 100,
    topQuadrant,
  };

  const narrative = await summarize(stats);

  await prisma.aiCoachMemory.create({
    data: { userId, summary: narrative, source: "WEEKLY_REPORT" },
  });

  return { ...stats, narrative };
}

async function summarize(stats: Omit<WeeklyReport, "narrative">): Promise<string> {
  const completion = await openai.chat.completions.create({
    model: "gpt-4.1",
    messages: [
      {
        role: "system",
        content:
          "Write a 2-sentence, warm but plain-spoken weekly recap from these stats. " +
          "No exclamation points, no 'great job', just an honest read on the week. Under 40 words.",
      },
      { role: "user", content: JSON.stringify(stats) },
    ],
  });
  return completion.choices[0]?.message?.content ?? "No summary available this week.";
}
