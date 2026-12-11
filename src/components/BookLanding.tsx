"use client";

import { useEffect, useRef, useState, type FormEvent, type TouchEvent } from "react";
import { BOOK_CONFIG, UZBEKISTAN_PROVINCES } from "@/data/book";

interface BookLandingProps {
  initialServerOrders: number;
}

interface SubmittedOrderSummary {
  orderId: string;
  name: string;
  phone: string;
  province: string;
  quantity: number;
  note: string;
}

function formatUzPhone(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (!digits.startsWith("998")) {
    digits = "998" + digits.replace(/^998/, "");
  }
  digits = digits.slice(0, 12);
  const m = digits.match(/^(\d{0,3})(\d{0,2})(\d{0,3})(\d{0,2})(\d{0,2})$/);
  return m ? ["+998", m[2], m[3], m[4], m[5]].filter(Boolean).join(" ") : "+998";
}

function collectUtmParams(): Record<string, string> {
  const keys = [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_content",
    "utm_term",
    "utm_id",
    "fbclid",
  ];
  const out: Record<string, string> = {};
  try {
    const params = new URLSearchParams(window.location.search);
    for (const key of keys) {
      const val = params.get(key);
      if (val && val.trim()) {
        out[key] = val.trim().slice(0, 120);
      }
    }
  } catch {
    // ignore URL parsing errors
  }
  return out;
}

export default function BookLanding({ initialServerOrders }: BookLandingProps) {
  const cfg = BOOK_CONFIG;
  const images = cfg.images.filter((src) => src.trim().length > 0);
  const hasTitle = cfg.title.trim().length > 0;
  const hasPrice = cfg.price.trim().length > 0;
  const hasDesc = cfg.description.trim().length > 0;

  // Gallery state
  const [slideIndex, setSlideIndex] = useState(0);
  const [imageReady, setImageReady] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const railRef = useRef<HTMLDivElement | null>(null);
  const touchStartX = useRef(0);
  const autoplayPaused = useRef(false);

  // Prose clamp state
  const proseRef = useRef<HTMLDivElement | null>(null);
  const [isClamped, setIsClamped] = useState(false);
  const [showMoreBtn, setShowMoreBtn] = useState(false);

  // Live order counter
  const [orderCount, setOrderCount] = useState(
    cfg.initialOrderCount + initialServerOrders
  );

  // Form state
  const formRef = useRef<HTMLFormElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const phoneInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("+998");
  const [province, setProvince] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState("");

  const [nameErr, setNameErr] = useState("");
  const [phoneErr, setPhoneErr] = useState("");
  const [formAlert, setFormAlert] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedOrder, setSubmittedOrder] =
    useState<SubmittedOrderSummary | null>(null);

  // Mobile sticky dock state
  const [formSeen, setFormSeen] = useState(false);

  // Sync live stats from server on mount
  useEffect(() => {
    fetch("/api/stats", { headers: { Accept: "application/json" } })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.ok && typeof data.orderCount === "number") {
          setOrderCount(cfg.initialOrderCount + data.orderCount);
        }
      })
      .catch(() => {});
  }, [cfg.initialOrderCount]);

  // Intersection reveal & prose clamp
  useEffect(() => {
    const revealables = Array.from(document.querySelectorAll("[data-rv]"));
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add("in");
            observer.unobserve(entry.target);
          }
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.05 }
      );
      revealables.forEach((el) => observer.observe(el));
      return () => observer.disconnect();
    } else {
      revealables.forEach((el) => el.classList.add("in"));
    }
  }, []);

  useEffect(() => {
    const prose = proseRef.current;
    if (prose && prose.scrollHeight > 260) {
      setIsClamped(true);
      setShowMoreBtn(true);
    }
  }, [cfg.description]);

  // Sticky dock observer
  useEffect(() => {
    const formEl = formRef.current;
    if (!formEl || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setFormSeen(entry.isIntersecting);
        }
      },
      { threshold: 0.12 }
    );
    observer.observe(formEl);
    return () => observer.disconnect();
  }, [submittedOrder]);

  // Gallery autoplay
  useEffect(() => {
    if (images.length < 2) return;
    const timer = setInterval(() => {
      if (!document.hidden && !autoplayPaused.current) {
        setImageReady(false);
        setSlideIndex((prev) => (prev + 1) % images.length);
      }
    }, 4500);
    return () => clearInterval(timer);
  }, [images.length]);

  // Center active thumbnail
  useEffect(() => {
    const rail = railRef.current;
    if (!rail || images.length < 2) return;
    const active = rail.children[slideIndex] as HTMLElement | undefined;
    if (!active) return;
    const target = active.offsetLeft - (rail.clientWidth - active.offsetWidth) / 2;
    const max = Math.max(0, rail.scrollWidth - rail.clientWidth);
    const left = Math.min(Math.max(0, target), max);
    if (rail.scrollTo) {
      rail.scrollTo({ left, behavior: "smooth" });
    } else {
      rail.scrollLeft = left;
    }
  }, [slideIndex, images.length]);

  function toggleTheme() {
    const root = document.documentElement;
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", next === "dark" ? "#082050" : "#1a5cf0");
    }
    try {
      localStorage.setItem("ansor_theme", next);
    } catch {
      // ignore storage error
    }
  }

  function goToSlide(idx: number) {
    if (images.length < 2) return;
    setImageReady(false);
    setSlideIndex((idx + images.length) % images.length);
  }

  function handleTouchStart(e: TouchEvent<HTMLDivElement>) {
    touchStartX.current = e.changedTouches[0].screenX;
    autoplayPaused.current = true;
  }

  function handleTouchEnd(e: TouchEvent<HTMLDivElement>) {
    const dx = touchStartX.current - e.changedTouches[0].screenX;
    if (Math.abs(dx) > 45) {
      goToSlide(dx > 0 ? slideIndex + 1 : slideIndex - 1);
    }
    autoplayPaused.current = false;
  }

  function scrollToForm() {
    if (submittedOrder) {
      setSubmittedOrder(null);
    }
    setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      setTimeout(() => {
        nameInputRef.current?.focus({ preventScroll: true });
      }, 420);
    }, 30);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormAlert("");
    setNameErr("");
    setPhoneErr("");

    const trimmedName = name.trim();
    const cleanPhone = phone.replace(/\s/g, "");

    let badInput: HTMLInputElement | null = null;
    if (!/^\+998\d{9}$/.test(cleanPhone)) {
      setPhoneErr("Raqamni to'liq kiriting (+998 XX XXX XX XX)");
      badInput = phoneInputRef.current;
    }
    if (trimmedName.length < 2) {
      setNameErr("Ismingizni kiriting");
      badInput = nameInputRef.current;
    }
    if (badInput) {
      badInput.focus();
      return;
    }

    const payload = {
      name: trimmedName,
      phone: phone.trim(),
      province: province.trim(),
      quantity,
      note: note.trim(),
      bookTitle: hasTitle ? cfg.title.trim() : "",
      bookPrice: hasPrice ? `${cfg.price.trim()} ${cfg.currency}` : "",
      utm: collectUtmParams(),
      pageUrl: window.location.href,
      referrer: document.referrer || "",
    };

    setSubmitting(true);
    try {
      const res = await fetch("/api/order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setFormAlert(
          data?.error || "Buyurtmani yuborishda xatolik yuz berdi."
        );
        return;
      }

      if (typeof data.orderCount === "number") {
        setOrderCount(cfg.initialOrderCount + data.orderCount);
      }
      setSubmittedOrder({
        orderId: data.orderId || "AB-1001",
        name: payload.name,
        phone: payload.phone,
        province: payload.province,
        quantity: payload.quantity,
        note: payload.note,
      });
    } catch {
      setFormAlert("Server bilan aloqa uzildi. Iltimos, qayta urinib ko'ring.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleResetOrder() {
    setName("");
    setPhone("+998");
    setProvince("");
    setQuantity(1);
    setNote("");
    setNameErr("");
    setPhoneErr("");
    setFormAlert("");
    setSubmittedOrder(null);
    setTimeout(() => nameInputRef.current?.focus(), 50);
  }

  const dockVisible = !formSeen && !submittedOrder;

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <a href="#" className="brand">
            {cfg.brandName}
          </a>

          <div className="topbar-msg">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M20 8h-3V4H3c-1.1 0-2 .9-2 2v11h2c0 1.66 1.34 3 3 3s3-1.34 3-3h6c0 1.66 1.34 3 3 3s3-1.34 3-3h2v-5l-3-4zM6 18.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm13.5-9l1.96 2.5H17V9.5h2.5zm-1.5 9c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z" />
            </svg>
            <span>{cfg.topBarText}</span>
          </div>

          <button
            type="button"
            className="theme"
            id="themeBtn"
            onClick={toggleTheme}
            aria-label="Yorug' yoki qorong'i rejim"
            title="Yorug' / Qorong'i rejim"
          >
            <svg className="moon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36A5.39 5.39 0 0 1 16.5 13 5.5 5.5 0 0 1 11 7.5c0-1.7.78-3.22 2-4.22-.33-.18-.66-.28-1-.28z" />
            </svg>
            <svg className="sun" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0-5 2 3h-4l2-3zm0 20-2-3h4l-2 3zM2 12l3-2v4l-3-2zm20 0-3 2v-4l3 2zM5 5l3.5.5L6.4 8.6 5 5zm14 14-3.5-.5 2.1-3.1L19 19zM19 5l-1.4 3.6-2.1-3.1L19 5zM5 19l1.4-3.6 2.1 3.1L5 19z" />
            </svg>
          </button>
        </div>
      </header>

      <main className="page">
        <div className="layout">
          {/* Chap ustun (Desktop) / Yuqori qism (Mobil): Kitob rasmlari */}
          <div className="media-col">
            <section className="media" aria-label="Kitob rasmlari">
              <div
                ref={stageRef}
                className={`stage${images.length > 0 ? " has-image" : ""}${
                  imageReady ? " ready" : ""
                }`}
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
              >
                {images.length > 0 ? (
                  <>
                    <img
                      src={images[slideIndex]}
                      alt={hasTitle ? cfg.title : "Kitob rasmi"}
                      width={600}
                      height={600}
                      loading="eager"
                      onLoad={() => setImageReady(true)}
                      onError={() => setImageReady(true)}
                    />
                    {images.length > 1 && (
                      <>
                        <span className="count">
                          {slideIndex + 1}/{images.length}
                        </span>
                        <button
                          type="button"
                          className="arrow prev"
                          onClick={() => goToSlide(slideIndex - 1)}
                          aria-label="Oldingi rasm"
                        >
                          <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z" />
                          </svg>
                        </button>
                        <button
                          type="button"
                          className="arrow next"
                          onClick={() => goToSlide(slideIndex + 1)}
                          aria-label="Keyingi rasm"
                        >
                          <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z" />
                          </svg>
                        </button>
                      </>
                    )}
                  </>
                ) : (
                  <div className="stage-empty">
                    <div className="stage-empty-box">
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M18 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zM6 4h5v8l-2.5-1.5L6 12V4zm12 16H6v-2h12v2zm0-4H6v-1.2l2.5 1.5 2.5-1.5V4h7v12z" />
                      </svg>
                      <span>Kitob rasmi</span>
                      <small>Keyinchalik qo&apos;shiladi</small>
                    </div>
                  </div>
                )}
              </div>

              {images.length > 1 && (
                <div className="rail" ref={railRef}>
                  {images.map((src, i) => (
                    <button
                      key={`${src}-${i}`}
                      type="button"
                      className={`thumb${i === slideIndex ? " on" : ""}`}
                      onClick={() => goToSlide(i)}
                      aria-label={`${i + 1}-rasm`}
                    >
                      <img
                        src={src}
                        alt={`${cfg.title || "Kitob"} — ${i + 1}`}
                        loading="lazy"
                      />
                    </button>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* O'ng ustun (Desktop) / Asosiy qism (Mobil) */}
          <div className="content-col">
            <section className="sheet">
              <h1 className={hasTitle ? "" : "is-empty"}>
                {hasTitle ? cfg.title : "Kitob nomi (keyinchalik qo'shiladi)"}
              </h1>

              {cfg.subtitle.trim() && (
                <p className="subtitle">{cfg.subtitle}</p>
              )}

              <div className="price">
                <span className={`amount${hasPrice ? "" : " is-empty"}`}>
                  {hasPrice ? cfg.price : "—"}
                </span>
                <span className="cur">{cfg.currency}</span>
                {cfg.oldPrice.trim() && (
                  <span className="old-price">
                    {cfg.oldPrice} {cfg.currency}
                  </span>
                )}
              </div>

              <div className="chips">
                {cfg.chips.map((label) => (
                  <span className="chip" key={label}>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
                    </svg>
                    {label}
                  </span>
                ))}
              </div>

              <div className="live">
                <span className="live-dot" aria-hidden="true" />
                <span>
                  <b>{orderCount} ta buyurtma</b> qabul qilindi
                </span>
              </div>
              <div className="live-note">
                Shu sahifadan berilgan haqiqiy buyurtmalar soni
              </div>

              <button type="button" className="cta" onClick={scrollToForm}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49c.08-.14.12-.31.12-.48 0-.55-.45-1-1-1H5.21l-.94-2H1zm16 16c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2z" />
                </svg>
                Buyurtma berish
              </button>

              <div className="callout" data-rv>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z" />
                </svg>
                <div>
                  <b>Oldindan to&apos;lov yo&apos;q</b>
                  <span>
                    Kuryer olib keladi, ochib ko&apos;rasiz — shundan keyin
                    to&apos;laysiz. Yoqmasa olmaysiz.
                  </span>
                </div>
              </div>

              <ul className="facts" data-rv>
                <li>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M20 8h-3V4H3c-1.1 0-2 .9-2 2v11h2c0 1.66 1.34 3 3 3s3-1.34 3-3h6c0 1.66 1.34 3 3 3s3-1.34 3-3h2v-5l-3-4zM6 18.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm12 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z" />
                  </svg>
                  <span>
                    Toshkent 1–2 kun
                    <br />
                    Viloyat 2–4 kun
                  </span>
                </li>
                <li>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15l-5-5 1.41-1.41L11 14.17l6.59-6.59L19 9l-8 8z" />
                  </svg>
                  <span>
                    Ko&apos;rib olasiz
                    <br />
                    keyin to&apos;laysiz
                  </span>
                </li>
                <li>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M20 15.5c-1.25 0-2.45-.2-3.57-.57a1 1 0 0 0-1.02.24l-2.2 2.2a15.045 15.045 0 0 1-6.59-6.59l2.2-2.21a.96.96 0 0 0 .25-1A11.36 11.36 0 0 1 8.5 4c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1 0 9.39 7.61 17 17 17 .55 0 1-.45 1-1v-3.5c0-.55-.45-1-1-1z" />
                  </svg>
                  <span>
                    Operator
                    <br />
                    qo&apos;ng&apos;iroq qiladi
                  </span>
                </li>
              </ul>

              <div className="pays" data-rv>
                <span>To&apos;lov:</span>
                <b className="cash">Naqd</b>
                <b className="click">Click</b>
                <b className="payme">Payme</b>
                <b className="uzum">Uzum</b>
              </div>

              <h2 data-rv>Kitob haqida</h2>
              <div
                ref={proseRef}
                className={`prose${isClamped ? " clamped" : ""}`}
                data-rv
              >
                {hasDesc ? (
                  <p>{cfg.description}</p>
                ) : (
                  <p className="prose-empty">
                    Kitob haqida ma&apos;lumotlar va narxi keyinchalik
                    qo&apos;shiladi.
                  </p>
                )}
              </div>
              {showMoreBtn && (
                <button
                  type="button"
                  className="more"
                  onClick={() => {
                    setIsClamped(false);
                    setShowMoreBtn(false);
                  }}
                >
                  To&apos;liq o&apos;qish
                </button>
              )}

              <h2 data-rv>Ko&apos;p so&apos;raladigan savollar</h2>
              <div className="faq" data-rv>
                {cfg.faq.map((item) => (
                  <details key={item.q}>
                    <summary>{item.q}</summary>
                    <p>{item.a}</p>
                  </details>
                ))}
              </div>
            </section>

            {/* Buyurtma formasi / Muvaffaqiyat oynasi */}
            <section id="orderSection">
              {!submittedOrder ? (
                <form
                  ref={formRef}
                  className="order"
                  id="orderForm"
                  onSubmit={handleSubmit}
                  noValidate
                >
                  <div className="order-head">
                    <h2>Buyurtma berish</h2>
                    <p>
                      Maydonlarni to&apos;ldiring — qolganini operator aniqlaydi
                    </p>
                  </div>

                  <div className="fld">
                    <label htmlFor="name">Ismingiz</label>
                    <input
                      ref={nameInputRef}
                      type="text"
                      id="name"
                      name="name"
                      placeholder="Masalan: Anvar"
                      autoComplete="name"
                      enterKeyHint="next"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        setNameErr("");
                      }}
                      className={nameErr ? "bad" : ""}
                      required
                    />
                    {nameErr && (
                      <div className="err" role="alert">
                        {nameErr}
                      </div>
                    )}
                  </div>

                  <div className="fld">
                    <label htmlFor="phone">Telefon raqamingiz</label>
                    <input
                      ref={phoneInputRef}
                      type="tel"
                      id="phone"
                      name="phone"
                      placeholder="+998 XX XXX XX XX"
                      autoComplete="tel"
                      inputMode="tel"
                      enterKeyHint="next"
                      maxLength={17}
                      value={phone}
                      onChange={(e) => {
                        setPhone(formatUzPhone(e.target.value));
                        setPhoneErr("");
                      }}
                      className={phoneErr ? "bad" : ""}
                      required
                    />
                    {phoneErr && (
                      <div className="err" role="alert">
                        {phoneErr}
                      </div>
                    )}
                  </div>

                  <div className="fld-row">
                    <div className="fld">
                      <label htmlFor="province">Viloyat / Shahar</label>
                      <select
                        id="province"
                        name="province"
                        value={province}
                        onChange={(e) => setProvince(e.target.value)}
                      >
                        <option value="">Tanlang (ixtiyoriy)</option>
                        {UZBEKISTAN_PROVINCES.map((prov) => (
                          <option key={prov} value={prov}>
                            {prov}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="fld">
                      <label htmlFor="quantity">Soni</label>
                      <div className="qty-box">
                        <button
                          type="button"
                          className="qty-btn"
                          onClick={() =>
                            setQuantity((q) => Math.max(1, q - 1))
                          }
                          aria-label="Kamaytirish"
                        >
                          −
                        </button>
                        <input
                          type="number"
                          id="quantity"
                          name="quantity"
                          value={quantity}
                          min={1}
                          max={99}
                          readOnly
                        />
                        <button
                          type="button"
                          className="qty-btn"
                          onClick={() =>
                            setQuantity((q) => Math.min(99, q + 1))
                          }
                          aria-label="Ko'paytirish"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="fld">
                    <label htmlFor="note">
                      Manzil yoki izoh <span className="opt">(ixtiyoriy)</span>
                    </label>
                    <input
                      type="text"
                      id="note"
                      name="note"
                      placeholder="Masalan: Tuman, mo'ljal..."
                      enterKeyHint="done"
                      maxLength={300}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                    />
                  </div>

                  {formAlert && (
                    <div className="form-alert" role="alert">
                      {formAlert}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="cta"
                    disabled={submitting}
                  >
                    {submitting ? (
                      <>
                        <svg
                          viewBox="0 0 24 24"
                          style={{ animation: "spin 1s linear infinite" }}
                          aria-hidden="true"
                        >
                          <path d="M12 4V2A10 10 0 0 0 2 12h2a8 8 0 0 1 8-8z" />
                        </svg>
                        Yuborilmoqda...
                      </>
                    ) : (
                      <>
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
                        </svg>
                        Buyurtmani tasdiqlash
                      </>
                    )}
                  </button>

                  <div className="assure">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z" />
                    </svg>
                    Ma&apos;lumotlaringiz uchinchi shaxsga berilmaydi
                  </div>
                </form>
              ) : (
                <div className="order success-card">
                  <div className="success-icon">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
                    </svg>
                  </div>
                  <h2>Buyurtmangiz qabul qilindi!</h2>
                  <p className="success-sub">
                    Buyurtma raqami: <b>#{submittedOrder.orderId}</b>
                  </p>
                  <div className="success-summary">
                    <div>
                      <span>Ism</span>
                      <b>{submittedOrder.name}</b>
                    </div>
                    <div>
                      <span>Telefon</span>
                      <b>{submittedOrder.phone}</b>
                    </div>
                    <div>
                      <span>Soni</span>
                      <b>{submittedOrder.quantity} dona</b>
                    </div>
                    {submittedOrder.province && (
                      <div>
                        <span>Hudud</span>
                        <b>{submittedOrder.province}</b>
                      </div>
                    )}
                    {hasTitle && (
                      <div>
                        <span>Kitob</span>
                        <b>{cfg.title}</b>
                      </div>
                    )}
                    {submittedOrder.note && (
                      <div>
                        <span>Izoh</span>
                        <b>{submittedOrder.note}</b>
                      </div>
                    )}
                  </div>
                  <p className="success-note">
                    Operatorimiz tez orada siz bilan bog&apos;lanib, yetkazib
                    berish tafsilotlarini aniqlaydi.
                  </p>
                  <button
                    type="button"
                    className="more success-again"
                    onClick={handleResetOrder}
                  >
                    Yana buyurtma berish
                  </button>
                </div>
              )}
            </section>

            <footer className="foot">{cfg.brandName}</footer>
          </div>
        </div>
      </main>

      {/* Mobil uchun suzuvchi pastki tugma */}
      <div className={`dock${dockVisible ? " on" : ""}`}>
        <button type="button" className="cta" onClick={scrollToForm}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49c.08-.14.12-.31.12-.48 0-.55-.45-1-1-1H5.21l-.94-2H1zm16 16c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2z" />
          </svg>
          Buyurtma berish
        </button>
      </div>
    </>
  );
}
