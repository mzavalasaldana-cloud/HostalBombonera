import { NextRequest, NextResponse } from "next/server";
import { runDailyCronJob } from "@/lib/cron";

function isAuthorizedCron(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const authHeader = request.headers.get("authorization");
  return authHeader === `Bearer ${secret}`;
}

async function handleCron(request: NextRequest) {
  if (!isAuthorizedCron(request)) {
    return NextResponse.json(
      { error: "No autorizado para ejecutar el cron diario." },
      { status: 401 }
    );
  }

  const summary = await runDailyCronJob();
  return NextResponse.json({ ok: true, ...summary });
}

export async function GET(request: NextRequest) {
  return handleCron(request);
}

export async function POST(request: NextRequest) {
  return handleCron(request);
}
