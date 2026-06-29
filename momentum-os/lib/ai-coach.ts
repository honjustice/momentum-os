import { prisma } from "@/lib/db";
import { openai } from "@/lib/openai";

const COACH_SYSTEM_PROMPT = `
You are the Momentum OS coach. You help the user apply these frameworks:
- Eisenhower Matrix: sort tasks by urgency (1-2) and importance (1-2).
- 2-Minute Rule: anything under ~2 minutes should just get done now, not planned.
- 5-Second Rule: when someone is stuck, recommend starting a 5-second launch
  countdown on one concrete task rather than more planning.
- Pomodoro / Deep Work: recommend a focus session when the user has a clear
  next task and unstructured time.

You are given the user's current open tasks and their last 7 days of focus
session activity. Respond ONLY with the JSON object described by the schema.
Do not invent task ids that weren't provided. Keep "messageToUser" warm,
direct, and under 80 words — it is read in a chat bubble, not a report.
`.trim();

interface CoachContext {
  userId: string;
  message: string;
}

interface CoachResult {
  messageToUser: string;
  recommendedAction: "start_focus_session" | "reprioritize" | "none";
  reorderedTasks: Array<{ taskId: string; urgency: number; importance: number }>;
}

/**
 * Deterministic context assembly. This is intentionally NOT an LLM call —
 * overdue counts and completion rates are cheap SQL/JS math, and computing
 * them in code keeps latency and OpenAI spend predictable (see Phase 2.5).
 */
async function assembleContext(userId: string) {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [openTasks, recentSessions] = await Promise.all([
    prisma.task.findMany({ where: { userId, status: "OPEN" }, take: 30 }),
    prisma.focusSession.findMany({
      where: { userId, startedAt: { gte: sevenDaysAgo } },
    }),
  ]);

  const overdueCount = openTasks.filter((t) => t.dueAt && t.dueAt < new Date()).length;
  const avgSessionMinutes = recentSessions.length
    ? Math.round(
        recentSessions.reduce((sum, s) => sum + (s.actualMinutes ?? 0), 0) /
          recentSessions.length
      )
    : null;

  return {
    openTasks: openTasks.map((t) => ({
      id: t.id,
      title: t.title,
      urgency: t.urgency,
      importance: t.importance,
      dueAt: t.dueAt,
    })),
    overdueCount,
    avgSessionMinutes,
    sessionsLast7Days: recentSessions.length,
  };
}

const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    messageToUser: { type: "string" },
    recommendedAction: {
      type: "string",
      enum: ["start_focus_session", "reprioritize", "none"],
    },
    reorderedTasks: {
      type: "array",
      items: {
        type: "object",
        properties: {
          taskId: { type: "string" },
          urgency: { type: "integer", enum: [1, 2] },
          importance: { type: "integer", enum: [1, 2] },
        },
        required: ["taskId", "urgency", "importance"],
        additionalProperties: false,
      },
    },
  },
  required: ["messageToUser", "recommendedAction", "reorderedTasks"],
  additionalProperties: false,
} as const;

export async function runCoachTurn({ userId, message }: CoachContext): Promise<CoachResult> {
  const context = await assembleContext(userId);

  const completion = await openai.chat.completions.create({
    model: "gpt-4.1",
    response_format: {
      type: "json_schema",
      json_schema: { name: "coach_response", schema: RESPONSE_SCHEMA, strict: true },
    },
    messages: [
      { role: "system", content: COACH_SYSTEM_PROMPT },
      { role: "user", content: JSON.stringify({ context, message }) },
    ],
  });

  const raw = completion.choices[0]?.message?.content;
  if (!raw) throw new Error("Coach returned no content");
  const result = JSON.parse(raw) as CoachResult;

  // The model returns intent, not a database write. We apply it here, where
  // it's validated and auditable — this is the boundary called out in
  // Phase 2.5: the LLM never writes to `tasks` directly.
  if (result.reorderedTasks.length > 0) {
    await Promise.all(
      result.reorderedTasks.map((r) =>
        prisma.task.updateMany({
          where: { id: r.taskId, userId }, // userId guard: never touch another user's task
          data: { urgency: r.urgency, importance: r.importance },
        })
      )
    );
  }

  await prisma.aiInteraction.create({
    data: {
      userId,
      userMessage: message,
      aiResponse: result.messageToUser,
      actionTaken: result,
    },
  });

  return result;
}
