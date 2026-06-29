import { NextResponse } from "next/server";
import { requireUser, AuthError } from "@/lib/auth";
import { generateWeeklyReport } from "@/lib/weekly-report";

export async function GET() {
  try {
    const user = await requireUser();
    const report = await generateWeeklyReport(user.id);
    return NextResponse.json(report);
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    console.error(err);
    return NextResponse.json({ error: "Couldn't generate this week's report" }, { status: 500 });
  }
}
