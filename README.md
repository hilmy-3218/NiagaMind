# NiagaMind — Permanent Algorithm-Based Business Decision Support System for MSMEs

> **"Turning Business Data into Smarter Decisions."**

NiagaMind adalah aplikasi web fullstack manajemen bisnis dan sistem pendukung pengambilan keputusan (Decision Support System / DSS) untuk UMKM. Seluruh analisis, peramalan permintaan, dan rekomendasi bisnis dihasilkan secara **otomatis dan permanen** melalui algoritma matematis, metode statistik, dan rule-based logic yang ditetapkan oleh developer di sisi server — **tanpa AI, Machine Learning, LLM, chatbot, atau konfigurasi rumus oleh pengguna**.

## Prinsip Permanent Algorithm System (`v2.0.0-permanent`)

- Pemilik UMKM cukup mencatat data operasional (produk, kategori, stok, penjualan, pembelian, pemasok).
- Seluruh konstanta, rumus, bobot, dan ambang batas didefinisikan secara permanen di `src/algorithms/config.ts` (`Object.freeze`) dan tidak memiliki tabel pengaturan maupun endpoint pengubah konfigurasi.
- Setiap hasil analisis di halaman **Analisis Algoritma** menyajikan 6 informasi dalam bahasa yang mudah dipahami UMKM: **Nama Algoritma**, **Hasil Perhitungan**, **Data yang Digunakan**, **Penjelasan Sederhana**, **Alasan Rekomendasi**, dan **Tindakan yang Disarankan**.

## Algoritma Permanen (`src/algorithms/`)

1. **Moving Average 7 Hari (`moving-average.ts`)** — Periode permanen 7 hari + evaluasi akurasi **MAE** (metode statistik, bukan AI).
2. **Economic Order Quantity (`eoq.ts`)** — `EOQ = √(2DS / H)` otomatis dari permintaan tahunan historis dan estimasi biaya default sistem (`S = Rp 50.000`, `H = Rp 2.500/unit/tahun`) dengan catatan transparan bahwa angka biaya merupakan estimasi default sistem.
3. **Reorder Point (`reorder-point.ts`)** — `ROP = (Daily Demand × Lead Time) + Safety Stock` menggunakan lead time pemasok (atau default 3 hari) dan kebijakan internal safety stock (`max(5 unit, ceil(dailyDemand × 2 hari))`).
4. **ABC Analysis (`abc-analysis.ts`)** — Klasifikasi Pareto permanen dengan ambang kumulatif **80% (A)**, **95% (B)**, dan **100% (C)**.
5. **Rule-Based Recommendation Engine (`recommendation-engine.ts`)** — Aturan deterministik permanen untuk restock ROP/EOQ, lonjakan/penurunan permintaan (±15%), prioritas Kategori A, dan deteksi slow-moving (30 hari).

## Skema Database PostgreSQL (10 Model Prisma)

`User`, `Category`, `Product`, `Sale`, `SaleItem`, `InventoryMovement`, `Supplier`, `PurchaseOrder`, `PurchaseOrderItem`, dan `AlgorithmResult` (menyimpan `algorithmType`, `productId`, `calculatedValue`, `inputData`, `calculatedAt`, `algorithmVersion`). Model `AlgorithmSetting` ditiadakan sesuai arsitektur Permanent Algorithm System.

## Instalasi & Menjalankan Lokal

```bash
cd niagamind-nextjs
npm install
cp .env.example .env
# Isi DATABASE_URL dan NEXTAUTH_SECRET di .env

npx prisma generate
npx prisma migrate dev
npm run prisma:seed   # Opsional, khusus development
npm run dev
```

Login demo (jika menjalankan seed): `owner@niagamind.id` / `NiagaMind123!`.

## Pengujian

```bash
npm run typecheck
npm test
```
