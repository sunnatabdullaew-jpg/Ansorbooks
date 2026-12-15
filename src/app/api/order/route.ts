import { NextRequest, NextResponse } from "next/server";
import {
  appendOrder,
  nextOrderStats,
  sendOrderToTelegram,
} from "@/lib/telegram";

export const dynamic = "force-dynamic";

function normalizePhone(raw: unknown): string {
  const digits = String(raw ?? "").replace(/\D/g, "");
  if (/^998\d{9}$/.test(digits)) return `+${digits}`;
  if (/^\d{9}$/.test(digits)) return `+998${digits}`;
  return "";
}

function sanitizeText(val: unknown, maxLen = 300): string {
  return String(val ?? "").trim().slice(0, maxLen);
}

function sanitizeUtm(utm: unknown): Record<string, string> {
  if (!utm || typeof utm !== "object" || Array.isArray(utm)) return {};
  const allowed = [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_content",
    "utm_term",
    "utm_id",
    "fbclid",
  ];
  const out: Record<string, string> = {};
  const record = utm as Record<string, unknown>;
  for (const key of allowed) {
    const val = record[key];
    if (typeof val === "string" && val.trim()) {
      out[key] = val.trim().slice(0, 120);
    }
  }
  return out;
}

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Noto'g'ri JSON format" },
      { status: 400 }
    );
  }

  const name = sanitizeText(body.name, 80);
  const phone = normalizePhone(body.phone);
  const province = sanitizeText(body.province, 80);
  const note = sanitizeText(body.note, 400);
  const quantity = Math.min(Math.max(Number(body.quantity) || 1, 1), 99);
  const bookTitle = sanitizeText(body.bookTitle, 160);
  const bookPrice = sanitizeText(body.bookPrice, 60);
  const pageUrl = sanitizeText(body.pageUrl, 240);
  const referrer = sanitizeText(body.referrer, 240);
  const utm = sanitizeUtm(body.utm);

  if (name.length < 2) {
    return NextResponse.json(
      { ok: false, field: "name", error: "Ismingizni to'liq kiriting" },
      { status: 400 }
    );
  }

  if (!phone) {
    return NextResponse.json(
      {
        ok: false,
        field: "phone",
        error: "Telefon raqamni +998 XX XXX XX XX ko'rinishida kiriting",
      },
      { status: 400 }
    );
  }

  const { orderCount, orderId } = nextOrderStats();
  const order = {
    orderId,
    createdAt: new Date().toISOString(),
    name,
    phone,
    province,
    quantity,
    note,
    bookTitle,
    bookPrice,
    utm,
    pageUrl,
    referrer,
    userAgent: sanitizeText(req.headers.get("user-agent"), 200),
  };

  appendOrder(order);

  let telegram: Awaited<ReturnType<typeof sendOrderToTelegram>> = {
    sent: false,
  };
  try {
    telegram = await sendOrderToTelegram(order);
  } catch (err) {
    telegram = {
      sent: false,
      reason: err instanceof Error ? err.message : "Telegram xatosi",
    };
  }

  if (!telegram.sent) {
    console.error("Buyurtma Telegramga yuborilmadi:", telegram);
  }

  return NextResponse.json({
    ok: true,
    orderId,
    orderCount,
    telegramSent: Boolean(telegram.sent),
    telegramInfo: telegram,
  });
}
