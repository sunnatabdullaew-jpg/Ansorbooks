import fs from "fs";
import os from "os";
import path from "path";

export interface OrderRecord {
  orderId: string;
  createdAt: string;
  name: string;
  phone: string;
  province: string;
  quantity: number;
  note: string;
  bookTitle: string;
  bookPrice: string;
  utm: Record<string, string>;
  pageUrl: string;
  referrer: string;
  userAgent: string;
}

interface StatsData {
  orderCount: number;
  lastSequence: number;
}

export interface TelegramUpdate {
  update_id?: number;
  message?: {
    chat?: { id?: number | string; type?: string; title?: string };
    text?: string;
    migrate_to_chat_id?: number | string;
  };
  edited_message?: { chat?: { id?: number | string }; text?: string };
  channel_post?: { chat?: { id?: number | string }; text?: string };
  my_chat_member?: { chat?: { id?: number | string } };
  callback_query?: { message?: { chat?: { id?: number | string } } };
}

export interface TelegramBotInfo {
  id: number;
  is_bot?: boolean;
  first_name?: string;
  username?: string;
}

function getBotToken(): string {
  return (process.env.TELEGRAM_BOT_TOKEN || "").trim();
}

export function getEnvChatIds(): string[] {
  return (process.env.TELEGRAM_CHAT_ID || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function isServerlessEnv(): boolean {
  return Boolean(
    process.env.VERCEL ||
      process.env.VERCEL_ENV ||
      process.env.AWS_LAMBDA_FUNCTION_NAME
  );
}

let cachedDataDir: string | null = null;

function getDataDir(): string {
  if (cachedDataDir) return cachedDataDir;

  const fallbackDir = path.join(os.tmpdir(), "ansorbooks-data");
  if (isServerlessEnv()) {
    cachedDataDir = fallbackDir;
    return cachedDataDir;
  }

  const localDir = path.join(process.cwd(), "data");
  try {
    if (!fs.existsSync(localDir)) {
      fs.mkdirSync(localDir, { recursive: true });
    }
    fs.accessSync(localDir, fs.constants.W_OK);
    cachedDataDir = localDir;
    return cachedDataDir;
  } catch {
    cachedDataDir = fallbackDir;
    return cachedDataDir;
  }
}

function getDataFile(filename: string): string {
  return path.join(getDataDir(), filename);
}

function ensureDataDir(): boolean {
  try {
    const dir = getDataDir();
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    return true;
  } catch (err) {
    console.error("Data papkasini yaratishda xato:", err);
    return false;
  }
}

function readJsonFile<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, "utf8")) as T;
  } catch {
    return fallback;
  }
}

function writeJsonFile(filePath: string, data: unknown): void {
  try {
    if (!ensureDataDir()) return;
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
  } catch (err) {
    console.error("JSON faylga yozishda xato:", err);
  }
}

export function getStats(): StatsData {
  return readJsonFile<StatsData>(getDataFile("stats.json"), {
    orderCount: 0,
    lastSequence: 1000,
  });
}

export function nextOrderStats(): { orderCount: number; orderId: string } {
  const statsFile = getDataFile("stats.json");
  const hasStatsFile = fs.existsSync(statsFile);
  const stats = getStats();
  const orderCount = Number(stats.orderCount || 0) + 1;

  // On ephemeral serverless cold starts without a persisted stats file,
  // generate a time-based sequence so order IDs don't repeat as #AB-1001.
  const baseSequence =
    isServerlessEnv() && !hasStatsFile
      ? Number(String(Date.now()).slice(-6))
      : Number(stats.lastSequence || 1000);
  const lastSequence = baseSequence + 1;

  writeJsonFile(statsFile, { orderCount, lastSequence });
  return { orderCount, orderId: `AB-${lastSequence}` };
}

export function appendOrder(order: OrderRecord): void {
  try {
    if (!ensureDataDir()) return;
    fs.appendFileSync(
      getDataFile("orders.jsonl"),
      JSON.stringify(order) + "\n",
      "utf8"
    );
  } catch (err) {
    console.error("Buyurtmani faylga yozishda xato:", err);
  }
}

export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function formatTashkentTime(date = new Date()): string {
  try {
    return new Intl.DateTimeFormat("uz-UZ", {
      timeZone: "Asia/Tashkent",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(date);
  } catch {
    return date.toISOString();
  }
}

export async function telegramApi<T = unknown>(
  method: string,
  payload?: Record<string, unknown>
): Promise<{
  ok: boolean;
  result?: T;
  description?: string;
  parameters?: { migrate_to_chat_id?: number | string };
}> {
  const token = getBotToken();
  if (!token) {
    return { ok: false, description: "TELEGRAM_BOT_TOKEN sozlanmagan" };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: payload ? "POST" : "GET",
      headers: payload ? { "Content-Type": "application/json" } : undefined,
      body: payload ? JSON.stringify(payload) : undefined,
      signal: controller.signal,
      cache: "no-store",
    });
    const text = await res.text();
    try {
      return JSON.parse(text) as {
        ok: boolean;
        result?: T;
        description?: string;
        parameters?: { migrate_to_chat_id?: number | string };
      };
    } catch {
      return { ok: false, description: `Telegram HTTP ${res.status}` };
    }
  } finally {
    clearTimeout(timer);
  }
}

function getSavedChatIds(): string[] {
  const saved = readJsonFile<unknown[]>(getDataFile("telegram-chats.json"), []);
  return Array.isArray(saved) ? saved.map(String) : [];
}

export function saveChatId(chatId: string | number): void {
  const strId = String(chatId).trim();
  if (!strId) return;
  const existing = new Set<string>(getSavedChatIds());
  if (!existing.has(strId)) {
    existing.add(strId);
    writeJsonFile(getDataFile("telegram-chats.json"), Array.from(existing));
  }
}

export function extractChatIdFromUpdate(upd: TelegramUpdate): string | null {
  const chatId =
    upd.message?.migrate_to_chat_id ??
    upd.message?.chat?.id ??
    upd.edited_message?.chat?.id ??
    upd.channel_post?.chat?.id ??
    upd.my_chat_member?.chat?.id ??
    upd.callback_query?.message?.chat?.id;
  if (chatId === undefined || chatId === null) return null;
  return String(chatId);
}

export async function getBotInfo(): Promise<TelegramBotInfo | null> {
  if (!getBotToken()) return null;
  try {
    const res = await telegramApi<TelegramBotInfo>("getMe");
    return res.ok && res.result ? res.result : null;
  } catch {
    return null;
  }
}

export async function getChatDetails(chatIds: string[]): Promise<
  Array<{
    id: string;
    type: string | null;
    title: string | null;
  }>
> {
  if (!getBotToken() || chatIds.length === 0) return [];
  const results = await Promise.all(
    chatIds.map(async (id) => {
      try {
        const res = await telegramApi<{
          id: number | string;
          type?: string;
          title?: string;
          username?: string;
          first_name?: string;
        }>("getChat", { chat_id: id });
        if (!res.ok || !res.result) {
          return { id, type: null, title: null };
        }
        return {
          id,
          type: res.result.type || null,
          title:
            res.result.title ||
            res.result.username ||
            res.result.first_name ||
            null,
        };
      } catch {
        return { id, type: null, title: null };
      }
    })
  );
  return results;
}

export async function discoverChatIds(): Promise<string[]> {
  const existing = new Set<string>([...getEnvChatIds(), ...getSavedChatIds()]);
  if (!getBotToken()) {
    return Array.from(existing);
  }

  try {
    const updates = await telegramApi<TelegramUpdate[]>("getUpdates", {
      allowed_updates: [
        "message",
        "edited_message",
        "channel_post",
        "my_chat_member",
        "callback_query",
      ],
    });
    if (updates?.ok && Array.isArray(updates.result)) {
      let added = false;
      for (const upd of updates.result) {
        const strId = extractChatIdFromUpdate(upd);
        if (strId && !existing.has(strId)) {
          existing.add(strId);
          added = true;
        }
      }
      if (added) {
        writeJsonFile(
          getDataFile("telegram-chats.json"),
          Array.from(existing)
        );
      }
    }
  } catch (err) {
    console.error("Telegram getUpdates xatosi:", err);
  }
  return Array.from(existing);
}

function buildOrderMessage(order: OrderRecord): string {
  const lines: string[] = [
    `<b>Yangi buyurtma #${escapeHtml(order.orderId)}</b>`,
    "",
    `<b>Ism:</b> ${escapeHtml(order.name)}`,
    `<b>Telefon:</b> <code>${escapeHtml(order.phone)}</code>`,
  ];

  if (order.province) {
    lines.push(`<b>Hudud:</b> ${escapeHtml(order.province)}`);
  }
  if (order.quantity) {
    lines.push(`<b>Soni:</b> ${escapeHtml(order.quantity)} dona`);
  }
  if (order.bookTitle) {
    lines.push(`<b>Kitob:</b> ${escapeHtml(order.bookTitle)}`);
  }
  if (order.bookPrice) {
    lines.push(`<b>Narxi:</b> ${escapeHtml(order.bookPrice)}`);
  }
  if (order.note) {
    lines.push(`<b>Izoh / Manzil:</b> ${escapeHtml(order.note)}`);
  }

  lines.push("");
  lines.push(`<b>Vaqt:</b> ${escapeHtml(formatTashkentTime())}`);

  const utmEntries = Object.entries(order.utm || {});
  if (utmEntries.length > 0) {
    const utmParts = utmEntries.map(
      ([k, v]) => `${escapeHtml(k)}=${escapeHtml(v)}`
    );
    lines.push(`<b>Manba (UTM):</b> ${utmParts.join(", ")}`);
  }

  if (order.pageUrl) {
    lines.push(`<b>Sahifa:</b> ${escapeHtml(order.pageUrl)}`);
  }
  if (order.referrer) {
    lines.push(`<b>Referrer:</b> ${escapeHtml(order.referrer)}`);
  }

  return lines.join("\n");
}

export async function sendOrderToTelegram(order: OrderRecord): Promise<{
  sent: boolean;
  deliveredTo?: number;
  totalTargets?: number;
  reason?: string;
}> {
  if (!getBotToken()) {
    return { sent: false, reason: "TELEGRAM_BOT_TOKEN sozlanmagan" };
  }

  const chatIds = await discoverChatIds();
  if (chatIds.length === 0) {
    return {
      sent: false,
      reason:
        "Chat ID topilmadi. Botga Telegramda /start yuboring yoki TELEGRAM_CHAT_ID kiriting.",
    };
  }

  const text = buildOrderMessage(order);
  const results = await Promise.allSettled(
    chatIds.map(async (chatId) => {
      const res = await telegramApi("sendMessage", {
        chat_id: chatId,
        text,
        parse_mode: "HTML",
        disable_web_page_preview: true,
      });
      if (!res.ok && res.parameters?.migrate_to_chat_id) {
        const migratedId = String(res.parameters.migrate_to_chat_id);
        saveChatId(migratedId);
        return telegramApi("sendMessage", {
          chat_id: migratedId,
          text,
          parse_mode: "HTML",
          disable_web_page_preview: true,
        });
      }
      return res;
    })
  );

  const succeeded = results.filter(
    (r) => r.status === "fulfilled" && r.value?.ok
  ).length;

  let failureReason: string | undefined;
  if (succeeded === 0) {
    for (const r of results) {
      if (r.status === "fulfilled" && !r.value?.ok && r.value?.description) {
        failureReason = r.value.description;
        break;
      }
      if (r.status === "rejected") {
        failureReason =
          r.reason instanceof Error ? r.reason.message : "Telegram xatosi";
        break;
      }
    }
  }

  return {
    sent: succeeded > 0,
    deliveredTo: succeeded,
    totalTargets: chatIds.length,
    ...(failureReason ? { reason: failureReason } : {}),
  };
}

export function isBotConfigured(): boolean {
  return Boolean(getBotToken());
}
