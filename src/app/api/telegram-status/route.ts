import { NextResponse } from "next/server";
import { discoverChatIds, isBotConfigured } from "@/lib/telegram";

export const dynamic = "force-dynamic";

export async function GET() {
  const chatIds = await discoverChatIds();
  return NextResponse.json({
    ok: true,
    botConfigured: isBotConfigured(),
    connectedChatsCount: chatIds.length,
  });
}
