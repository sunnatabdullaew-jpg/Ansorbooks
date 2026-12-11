export interface FaqItem {
  q: string;
  a: string;
}

export interface BookConfig {
  brandName: string;
  topBarText: string;
  title: string;
  subtitle: string;
  price: string;
  oldPrice: string;
  currency: string;
  images: string[];
  description: string;
  chips: string[];
  initialOrderCount: number;
  faq: FaqItem[];
}

/**
 * Kitob ma'lumotlari hozircha bo'sh qoldirilgan.
 * Keyinchalik ma'lumotlar berilganda shu obyektga qo'shiladi.
 */
export const BOOK_CONFIG: BookConfig = {
  brandName: "Ansorbooks",
  topBarText: "Oldindan to'lovsiz · O'zbekiston bo'ylab",

  title: "",
  subtitle: "",
  price: "",
  oldPrice: "",
  currency: "so'm",
  images: [],
  description: "",

  chips: ["Oldindan to'lovsiz", "Rasmiylashtirish bepul"],
  initialOrderCount: 0,

  faq: [
    {
      q: "Pulni qachon to'layman?",
      a: "Kuryer mahsulotni yetkazib beradi, siz ochib ko'rasiz — va faqat shundan keyin to'laysiz. Oldindan hech qanday pul o'tkazish talab qilinmaydi.",
    },
    {
      q: "Buyurtmadan keyin nima bo'ladi?",
      a: "Operatorimiz siz qoldirgan raqamga qo'ng'iroq qiladi, manzil va yetkazish vaqtini aniqlaydi. Tasdiqlamaguningizcha buyurtma jo'natilmaydi.",
    },
    {
      q: "Necha kunda yetib keladi?",
      a: "Toshkent shahri bo'ylab odatda 1–2 kun, viloyatlarga 2–4 kun. Aniq muddatni operator qo'ng'iroq paytida aytadi.",
    },
    {
      q: "Yoqmasa olmasam bo'ladimi?",
      a: "Ha. Kuryer oldida ko'rib chiqasiz — yoqmasa olmaysiz va hech narsa to'lamaysiz. Hech qanday jarima yo'q.",
    },
    {
      q: "Ma'lumotlarim qayerga ketadi?",
      a: "Ism va telefon raqamingiz faqat shu buyurtmani rasmiylashtirish uchun ishlatiladi. Uchinchi shaxslarga berilmaydi.",
    },
  ],
};

export const UZBEKISTAN_PROVINCES = [
  "Toshkent shahri",
  "Toshkent viloyati",
  "Andijon viloyati",
  "Buxoro viloyati",
  "Farg'ona viloyati",
  "Jizzax viloyati",
  "Xorazm viloyati",
  "Namangan viloyati",
  "Navoiy viloyati",
  "Qashqadaryo viloyati",
  "Qoraqalpog'iston",
  "Samarqand viloyati",
  "Sirdaryo viloyati",
  "Surxondaryo viloyati",
] as const;
