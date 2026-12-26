import Link from "next/link";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { BarChart3, Calculator, CheckCircle2, Layers, ShieldCheck, TrendingUp } from "lucide-react";

export default async function HomePage() {
  const session = await getServerSession(authOptions);
  if (session?.user) {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 font-bold text-white shadow-sm">
              N
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-slate-900">NiagaMind</span>
              <p className="text-[11px] text-slate-500">Algorithm-Based Business DSS</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Masuk
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-emerald-700"
            >
              Daftar Gratis
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-16">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-semibold text-emerald-700">
            <Calculator className="h-3.5 w-3.5" />
            100% Algoritma Matematis & Statistik — Tanpa AI Black-Box
          </span>
          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Turning Business Data into Smarter Decisions.
          </h1>
          <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
            NiagaMind membantu UMKM mengelola produk, stok, transaksi penjualan, dan pembelian dengan
            dukungan keputusan berbasis <strong>Moving Average</strong>, <strong>EOQ</strong>,{" "}
            <strong>Reorder Point (ROP)</strong>, dan <strong>ABC Analysis</strong> yang transparan dan
            terukur.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/register"
              className="rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
            >
              Mulai Kelola Bisnis
            </Link>
            <Link
              href="/login"
              className="rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              Masuk ke Dashboard
            </Link>
          </div>
        </div>

        <section className="mt-16 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: TrendingUp,
              title: "Moving Average",
              desc: "Peramalan permintaan statistik 3, 7, atau 14 hari lengkap dengan evaluasi akurasi MAE.",
            },
            {
              icon: Calculator,
              title: "EOQ Optimal",
              desc: "Menghitung jumlah pemesanan paling ekonomis untuk menekan biaya pesan & simpan.",
            },
            {
              icon: Layers,
              title: "Reorder Point (ROP)",
              desc: "Peringatan restock otomatis berdasarkan permintaan harian, lead time, dan safety stock.",
            },
            {
              icon: BarChart3,
              title: "ABC Analysis",
              desc: "Klasifikasi Pareto kontribusi omzet untuk menentukan prioritas pengawasan persediaan.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <item.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">{item.desc}</p>
            </div>
          ))}
        </section>

        <section className="mt-12 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-6 w-6 text-emerald-600" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Integritas Data PostgreSQL & Rule-Based Engine
                </h2>
                <p className="text-xs text-slate-500">
                  Transaksi atomik, audit trail pergerakan stok, dan isolasi kepemilikan data per akun UMKM.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
              <span className="flex items-center gap-1"><CheckCircle2 className="h-4 w-4 text-emerald-600" /> Transparan</span>
              <span className="flex items-center gap-1"><CheckCircle2 className="h-4 w-4 text-emerald-600" /> Terukur</span>
              <span className="flex items-center gap-1"><CheckCircle2 className="h-4 w-4 text-emerald-600" /> Export CSV</span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
