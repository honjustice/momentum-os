import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser, AuthError } from "@/lib/auth";
import { bucketByEisenhower } from "@/lib/matrix";

export async function GET() {
  try {
    const user = await requireUser();
    const tasks = await prisma.task.findMany({
      where: { userId: user.id, status: "OPEN" },
      orderBy: { createdAt: "desc" },
    });

    // Bucketing lives in lib/matrix.ts, not here — keeps the matrix
    // component a dumb renderer and the quadrant logic unit-testable
    // without a database (see tests/matrix.test.ts).
    const matrix = bucketByEisenhower(tasks);

    return NextResponse.json({ matrix });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    console.error(err);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
