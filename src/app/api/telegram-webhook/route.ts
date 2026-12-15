import { NextRequest, NextResponse } from "next/server";
import {
  escapeHtml,
  extractChatIdFromUpdate,
  saveChatId,
  telegramApi,
  type TelegramUpdate,
} from "@/lib/telegram";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  let update: TelegramUpdate;
  try {
    update = (await req.json()) as TelegramUpdate;
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const chatId = extractChatIdFromUpdate(update);
  if (chatId) {
    saveChatId(chatId);
    const text = (
      update.message?.text ||
      update.edited_message?.text ||
      ""
    ).trim();

    if (/^\/(start|myid|id)\b/i.test(text)) {
      await telegramApi("sendMessage", {
        chat_id: chatId,
        parse_mode: "HTML",
        text: [
          "<b>Ansorbooks buyurtma boti tayyor!</b>",
          "",
          `Sizning Chat ID: <code>${escapeHtml(chatId)}</code>`,
          "",
          "Vercelda doimiy ishlashi uchun ushbu Chat ID ni <code>TELEGRAM_CHAT_ID</code> environment variable ga qo'shing.",
        ].join("\n"),
      }).catch(() => {});
    }
  }

  return NextResponse.json({ ok: true });
}
