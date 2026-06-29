import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser, AuthError } from "@/lib/auth";

const createTaskSchema = z.object({
  title: z.string().min(1).max(280),
  urgency: z.number().int().min(1).max(2).optional(),
  importance: z.number().int().min(1).max(2).optional(),
  estimatedMinutes: z.number().int().positive().optional(),
  dueAt: z.string().datetime().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const user = await requireUser();
    const status = req.nextUrl.searchParams.get("status") ?? "OPEN";

    const tasks = await prisma.task.findMany({
      where: { userId: user.id, status: status as "OPEN" | "DONE" | "ARCHIVED" },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ tasks });
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const parsed = createTaskSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const task = await prisma.task.create({
      data: {
        userId: user.id,
        title: parsed.data.title,
        urgency: parsed.data.urgency,
        importance: parsed.data.importance,
        estimatedMinutes: parsed.data.estimatedMinutes,
        dueAt: parsed.data.dueAt ? new Date(parsed.data.dueAt) : undefined,
      },
    });

    return NextResponse.json({ task }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}

function handleError(err: unknown) {
  if (err instanceof AuthError) {
    return NextResponse.json({ error: err.message }, { status: 401 });
  }
  console.error(err);
  return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
}
