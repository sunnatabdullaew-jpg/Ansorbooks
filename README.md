# Ansorbooks

Kitob savdosi uchun moslashuvchan (desktop va mobil) Next.js landing sahifasi hamda Telegram bot buyurtma tizimi.

## Imkoniyatlar

- **Desktop va Mobil dizayn**: Desktopda 2 ustunli (sticky rasm galereyasi), mobilda esa yagona ustun va pastki suzuvchi buyurtma tugmasi.
- **Dark / Light rejim**: Brauzer mavzusini avtomatik aniqlash va `localStorage` orqali saqlash.
- **Telegram bot integratsiyasi**: Yuborilgan barcha buyurtma ma'lumotlari (ism, telefon, hudud, soni, izoh, kitob nomi/narxi, UTM va sahifa manzili) Telegram botga yuboriladi va `data/orders.jsonl` ga zaxira sifatida yoziladi.
- **Markazlashgan kitob sozlamalari**: Kitob nomi, rasmlari, narxi va tavsifi [src/data/book.ts](src/data/book.ts) faylida boshqariladi.

## Ishga tushirish

1. Paketlarni o'rnating:
   ```bash
   npm install
   ```

2. `.env.local` faylini yarating (namuna: `.env.example`):
   ```env
   TELEGRAM_BOT_TOKEN=your_telegram_bot_token_here
   TELEGRAM_CHAT_ID=
   ```

3. Telegram botga `/start` yuboring (yoki `TELEGRAM_CHAT_ID` ni kiriting) va serverni ishga tushiring:
   ```bash
   npm run dev
   ```
# Ansorbooks
