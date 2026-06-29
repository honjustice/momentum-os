import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser, AuthError } from "@/lib/auth";

const DEFAULT_MINUTES: Record<string, number> = {
  POMODORO: 25,
  DEEP_WORK: 90,
  FIVE_SECOND_LAUNCH: 0, // the countdown itself, not a work block
};

const startSchema = z.object({
  type: z.enum(["POMODORO", "DEEP_WORK", "FIVE_SECOND_LAUNCH"]),
  taskId: z.string().uuid().optional(),
  plannedMinutes: z.number().int().positive().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const parsed = startSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const session = await prisma.focusSession.create({
      data: {
        userId: user.id,
        taskId: parsed.data.taskId,
        type: parsed.data.type,
        plannedMinutes: parsed.data.plannedMinutes ?? DEFAULT_MINUTES[parsed.data.type],
        startedAt: new Date(),
      },
    });

    return NextResponse.json({ session }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    console.error(err);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
