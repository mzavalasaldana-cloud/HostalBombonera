import { NextResponse } from "next/server";
import { getDailyAvailabilityCalendar } from "@/lib/availability";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawGuests = Number(searchParams.get("guests") ?? "2");
  const guestsCount = Number.isFinite(rawGuests)
    ? Math.max(1, Math.min(4, Math.trunc(rawGuests)))
    : 2;

  try {
    const slots = await getDailyAvailabilityCalendar({
      days: 14,
      guestsCount,
    });
    return NextResponse.json({ slots });
  } catch {
    return NextResponse.json({ slots: [] }, { status: 200 });
  }
}
