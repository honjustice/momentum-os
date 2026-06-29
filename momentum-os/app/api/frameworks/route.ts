import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser, AuthError } from "@/lib/auth";

export async function GET() {
  try {
    const user = await requireUser();
    const frameworks = await prisma.frameworkDefinition.findMany({
      where: { enabledTiers: { has: user.planTier } },
      orderBy: { engine: "asc" },
    });
    return NextResponse.json({ frameworks });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    console.error(err);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
