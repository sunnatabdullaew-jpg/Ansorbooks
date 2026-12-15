# Ansorbooks

Kitob savdosi uchun moslashuvchan (desktop va mobil) Next.js landing sahifasi hamda Telegram bot buyurtma tizimi.

## Imkoniyatlar

- **Desktop va Mobil dizayn**: Desktopda 2 ustunli (sticky rasm galereyasi), mobilda esa yagona ustun va pastki suzuvchi buyurtma tugmasi.
- **Dark / Light rejim**: Brauzer mavzusini avtomatik aniqlash va `localStorage` orqali saqlash.
- **Telegram bot integratsiyasi**: Yuborilgan barcha buyurtma ma'lumotlari (ism, telefon, hudud, soni, izoh, kitob nomi/narxi, UTM va sahifa manzili) Telegram botga yuboriladi va lokal muhitda `data/orders.jsonl` ga zaxira sifatida yoziladi.
- **Vercel mosligi**: Serverless muhitda (`/tmp`) fayl tizimi xatolarisiz ishlaydi.
- **Markazlashgan kitob sozlamalari**: Kitob nomi, rasmlari, narxi va tavsifi [src/data/book.ts](src/data/book.ts) faylida boshqariladi.

## Ishga tushirish (Lokal)

1. Paketlarni o'rnating:
   ```bash
   npm install
   ```

2. `.env.local` faylini tekshiring (namuna: `.env.example`):
   ```env
   TELEGRAM_BOT_TOKEN=your_telegram_bot_token_here
   TELEGRAM_CHAT_ID=
   ```

3. Telegramda `@Ansorbooks_bot` botiga `/start` yuboring (yoki `TELEGRAM_CHAT_ID` ni kiriting) va serverni ishga tushiring:
   ```bash
   npm run dev
   ```

## Vercelga joylashtirish

1. Loyihani Vercelga ulang (`vercel` yoki GitHub orqali import qiling).
2. Telegramda `@Ansorbooks_bot` botiga `/start` yuboring.
3. `https://sizning-saytingiz.vercel.app/api/telegram-status` manzilini ochib `chatIds` dagi raqamni oling va Vercel Project Settings → Environment Variables bo'limiga qo'shing:
   - `TELEGRAM_BOT_TOKEN` — bot tokeni
   - `TELEGRAM_CHAT_ID` — sizning Chat ID raqamingiz (vergul bilan bir nechta kiritish mumkin; bu 24 soatdan keyin ham buyurtmalar doimiy kelishini kafolatlaydi).
