import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/layout/providers";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "NiagaMind — Algorithm-Based Business Decision Support System for MSMEs",
  description:
    "Turning Business Data into Smarter Decisions. Platform manajemen bisnis dan sistem pendukung keputusan UMKM berbasis algoritma matematis.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={inter.variable}>
      <body className="min-h-screen bg-slate-50 font-sans text-slate-800">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
