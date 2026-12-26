"use client";

import * as React from "react";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toast";

export default function SettingsPage() {
  const { notify } = useToast();
  const [profile, setProfile] = React.useState({
    name: "",
    businessName: "",
    phone: "",
    currentPassword: "",
    newPassword: "",
  });

  React.useEffect(() => {
    fetch("/api/profile")
      .then((res) => res.json())
      .then((json: { success: boolean; data?: { name: string; businessName: string; phone: string | null } }) => {
        if (json.success && json.data) {
          setProfile((prev) => ({
            ...prev,
            name: json.data!.name,
            businessName: json.data!.businessName,
            phone: json.data!.phone ?? "",
          }));
        }
      });
  }, []);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profile),
    });
    const json = (await res.json()) as { success: boolean; error?: string };
    if (!res.ok || !json.success) {
      notify(json.error ?? "Gagal memperbarui profil.", "error");
      return;
    }
    notify("Profil pengguna berhasil diperbarui.");
    setProfile((prev) => ({ ...prev, currentPassword: "", newPassword: "" }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Pengaturan Akun & Usaha</h1>
        <p className="text-sm text-slate-500">
          Kelola identitas pemilik usaha dan keamanan akun Anda.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Profil & Identitas UMKM</CardTitle>
            <CardDescription>Informasi akun dan pembaruan password</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={saveProfile} className="space-y-4">
              <div className="space-y-1">
                <Label>Nama Lengkap</Label>
                <Input
                  required
                  value={profile.name}
                  onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Nama Usaha / UMKM</Label>
                <Input
                  required
                  value={profile.businessName}
                  onChange={(e) => setProfile({ ...profile, businessName: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>No. Telepon</Label>
                <Input
                  value={profile.phone}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                />
              </div>
              <div className="grid gap-3 pt-2 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label>Password Saat Ini</Label>
                  <Input
                    type="password"
                    value={profile.currentPassword}
                    onChange={(e) => setProfile({ ...profile, currentPassword: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Password Baru (Opsional)</Label>
                  <Input
                    type="password"
                    value={profile.newPassword}
                    onChange={(e) => setProfile({ ...profile, newPassword: e.target.value })}
                  />
                </div>
              </div>
              <Button type="submit">Simpan Perubahan</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
              Sistem Analisis Otomatis
            </CardTitle>
            <CardDescription>Tanpa konfigurasi teknis yang rumit</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs leading-relaxed text-slate-600">
            <p>
              Seluruh metode analisis bisnis di NiagaMind (Moving Average 7 Hari, EOQ, Reorder Point, ABC
              Analysis, dan mesin rekomendasi) bekerja secara <strong>otomatis dan permanen</strong> di server.
            </p>
            <p>
              Anda cukup mencatat produk, stok, pembelian, dan penjualan secara rutin — sistem langsung
              menghitung dan menyajikan rekomendasi yang mudah dipahami pada halaman{" "}
              <strong>Analisis Algoritma</strong>.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
