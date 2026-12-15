import { NextResponse } from "next/server";
import {
  discoverChatIds,
  getBotInfo,
  getChatDetails,
  getEnvChatIds,
  isBotConfigured,
} from "@/lib/telegram";

export const dynamic = "force-dynamic";

export async function GET() {
  const [chatIds, botInfo] = await Promise.all([
    discoverChatIds(),
    getBotInfo(),
  ]);
  const chats = await getChatDetails(chatIds);

  return NextResponse.json({
    ok: true,
    botConfigured: isBotConfigured(),
    botValid: Boolean(botInfo?.username),
    botUsername: botInfo?.username || null,
    connectedChatsCount: chatIds.length,
    chatIds,
    chats,
    envChatIdConfigured: getEnvChatIds().length > 0,
  });
}
