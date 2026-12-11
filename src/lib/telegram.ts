import fs from "fs";
import path from "path";

const BOT_TOKEN =
  process.env.TELEGRAM_BOT_TOKEN ||
  "9193572761:AAFzxXK3jL8CoqJQnm4ktdKIDRiP0BMQrCY";

const ENV_CHAT_IDS = (process.env.TELEGRAM_CHAT_ID || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const DATA_DIR = path.join(process.cwd(), "data");
const ORDERS_FILE = path.join(DATA_DIR, "orders.jsonl");
const STATS_FILE = path.join(DATA_DIR, "stats.json");
const CHATS_FILE = path.join(DATA_DIR, "telegram-chats.json");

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

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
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
  ensureDataDir();
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
}

export function getStats(): StatsData {
  return readJsonFile<StatsData>(STATS_FILE, {
    orderCount: 0,
    lastSequence: 1000,
  });
}

export function nextOrderStats(): { orderCount: number; orderId: string } {
  const stats = getStats();
  const orderCount = Number(stats.orderCount || 0) + 1;
  const lastSequence = Number(stats.lastSequence || 1000) + 1;
  writeJsonFile(STATS_FILE, { orderCount, lastSequence });
  return { orderCount, orderId: `AB-${lastSequence}` };
}

export function appendOrder(order: OrderRecord): void {
  ensureDataDir();
  fs.appendFileSync(ORDERS_FILE, JSON.stringify(order) + "\n", "utf8");
}

function escapeHtml(value: unknown): string {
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

async function telegramApi<T = unknown>(
  method: string,
  payload?: Record<string, unknown>
): Promise<{ ok: boolean; result?: T; description?: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
      method: payload ? "POST" : "GET",
      headers: payload ? { "Content-Type": "application/json" } : undefined,
      body: payload ? JSON.stringify(payload) : undefined,
      signal: controller.signal,
      cache: "no-store",
    });
    return (await res.json()) as {
      ok: boolean;
      result?: T;
      description?: string;
    };
  } finally {
    clearTimeout(timer);
  }
}

function getSavedChatIds(): string[] {
  const saved = readJsonFile<unknown[]>(CHATS_FILE, []);
  return Array.isArray(saved) ? saved.map(String) : [];
}

interface TelegramUpdate {
  message?: { chat?: { id?: number | string } };
  edited_message?: { chat?: { id?: number | string } };
  channel_post?: { chat?: { id?: number | string } };
  my_chat_member?: { chat?: { id?: number | string } };
}

export async function discoverChatIds(): Promise<string[]> {
  const existing = new Set<string>([...ENV_CHAT_IDS, ...getSavedChatIds()]);
  try {
    const updates = await telegramApi<TelegramUpdate[]>("getUpdates");
    if (updates?.ok && Array.isArray(updates.result)) {
      let added = false;
      for (const upd of updates.result) {
        const msg =
          upd.message ||
          upd.edited_message ||
          upd.channel_post ||
          upd.my_chat_member;
        const chatId = msg?.chat?.id;
        if (chatId !== undefined && chatId !== null) {
          const strId = String(chatId);
          if (!existing.has(strId)) {
            existing.add(strId);
            added = true;
          }
        }
      }
      if (added) {
        writeJsonFile(CHATS_FILE, Array.from(existing));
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
  if (!BOT_TOKEN) {
    return { sent: false, reason: "BOT_TOKEN sozlanmagan" };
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
    chatIds.map((chatId) =>
      telegramApi("sendMessage", {
        chat_id: chatId,
        text,
        parse_mode: "HTML",
        disable_web_page_preview: true,
      })
    )
  );

  const succeeded = results.filter(
    (r) => r.status === "fulfilled" && r.value?.ok
  ).length;

  return {
    sent: succeeded > 0,
    deliveredTo: succeeded,
    totalTargets: chatIds.length,
  };
}

export function isBotConfigured(): boolean {
  return Boolean(BOT_TOKEN);
}
