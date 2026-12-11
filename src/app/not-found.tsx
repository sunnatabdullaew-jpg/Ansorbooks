import Link from "next/link";

export default function NotFound() {
  return (
    <main className="page" style={{ paddingTop: 48 }}>
      <div className="sheet" style={{ margin: "0 12px", textAlign: "center" }}>
        <h1>Sahifa topilmadi</h1>
        <p className="subtitle" style={{ marginTop: 10 }}>
          Kechirasiz, siz izlayotgan sahifa mavjud emas.
        </p>
        <div style={{ marginTop: 20 }}>
          <Link
            href="/"
            className="cta"
            style={{ textDecoration: "none", display: "inline-flex", width: "auto", padding: "14px 24px" }}
          >
            Bosh sahifaga qaytish
          </Link>
        </div>
      </div>
    </main>
  );
}
