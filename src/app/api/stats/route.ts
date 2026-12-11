import { NextResponse } from "next/server";
import { getStats } from "@/lib/telegram";

export const dynamic = "force-dynamic";

export async function GET() {
  const stats = getStats();
  return NextResponse.json({
    ok: true,
    orderCount: Number(stats.orderCount || 0),
  });
}
