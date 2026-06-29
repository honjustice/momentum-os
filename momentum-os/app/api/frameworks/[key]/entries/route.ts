import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser, AuthError } from "@/lib/auth";

// Payload shape is intentionally framework-specific (a Feynman entry looks
// nothing like a premortem entry) so we only validate the generic envelope
// here. Each framework's own component is responsible for the shape of
// `payload` it sends — that's the tradeoff for not needing a new table
// (and a new route) per framework, called out in Phase 2.
const writeSchema = z.object({
  payload: z.record(z.unknown()),
  taskId: z.string().uuid().optional(),
});

async function resolveFramework(key: string, planTier: string) {
  const framework = await prisma.frameworkDefinition.findUnique({ where: { key } });
  if (!framework) return { framework: null, allowed: false };
  return { framework, allowed: framework.enabledTiers.includes(planTier as never) };
}

export async function GET(_req: NextRequest, { params }: { params: { key: string } }) {
  try {
    const user = await requireUser();
    const { framework, allowed } = await resolveFramework(params.key, user.planTier);

    if (!framework) {
      return NextResponse.json({ error: "Unknown framework" }, { status: 404 });
    }
    if (!allowed) {
      return NextResponse.json({ error: "Upgrade required for this framework" }, { status: 403 });
    }

    const entries = await prisma.frameworkEntry.findMany({
      where: { userId: user.id, frameworkKey: params.key },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ entries });
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: NextRequest, { params }: { params: { key: string } }) {
  try {
    const user = await requireUser();
    const { framework, allowed } = await resolveFramework(params.key, user.planTier);

    if (!framework) {
      return NextResponse.json({ error: "Unknown framework" }, { status: 404 });
    }
    if (!allowed) {
      return NextResponse.json({ error: "Upgrade required for this framework" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = writeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const entry = await prisma.frameworkEntry.create({
      data: {
        userId: user.id,
        frameworkKey: params.key,
        taskId: parsed.data.taskId,
        payload: parsed.data.payload,
      },
    });

    return NextResponse.json({ entry }, { status: 201 });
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
