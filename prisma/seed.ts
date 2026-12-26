/**
 * Development Seed Script for NiagaMind
 * Hanya digunakan untuk lingkungan development/evaluasi lokal.
 * Jangan dijalankan di database production.
 */
import { PrismaClient, InventoryMovementType, SaleStatus, PurchaseOrderStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main(): Promise<void> {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Seed script tidak boleh dijalankan pada environment production.");
  }

  console.log("Memulai seeding data development NiagaMind (Permanent Algorithm System)...");

  const passwordHash = await bcrypt.hash("NiagaMind123!", 12);

  const user = await prisma.user.upsert({
    where: { email: "owner@niagamind.id" },
    update: {},
    create: {
      name: "Budi Santoso",
      email: "owner@niagamind.id",
      passwordHash,
      businessName: "UD Berkah Niaga Nusantara",
      role: "OWNER",
      phone: "081234567890",
    },
  });

  const categoryDefs = [
    { name: "Minuman Kemasan", description: "Kopi, teh, dan minuman siap saji" },
    { name: "Bahan Pokok", description: "Beras, minyak goreng, gula, dan tepung" },
    { name: "Makanan Ringan", description: "Keripik, biskuit, dan camilan UMKM" },
    { name: "Perlengkapan Rumah", description: "Sabun, deterjen, dan kebersihan" },
  ];

  const categories = new Map<string, string>();
  for (const cat of categoryDefs) {
    const created = await prisma.category.upsert({
      where: { userId_name: { userId: user.id, name: cat.name } },
      update: {},
      create: { userId: user.id, name: cat.name, description: cat.description },
    });
    categories.set(cat.name, created.id);
  }

  const productDefs = [
    {
      sku: "NM-BP-001",
      name: "Beras Premium 5kg",
      category: "Bahan Pokok",
      purchasePrice: 64000,
      sellingPrice: 76000,
      stock: 18,
      minStock: 15,
      description: "Beras pulen kualitas super kemasan 5 kilogram",
      dailyBase: 8,
      trendFactor: 1.25,
    },
    {
      sku: "NM-BP-002",
      name: "Minyak Goreng Sawit 2L",
      category: "Bahan Pokok",
      purchasePrice: 31000,
      sellingPrice: 37500,
      stock: 14,
      minStock: 20,
      description: "Minyak goreng kemasan pouch 2 liter",
      dailyBase: 10,
      trendFactor: 1.05,
    },
    {
      sku: "NM-MN-001",
      name: "Kopi Arabika Bubuk 250g",
      category: "Minuman Kemasan",
      purchasePrice: 32000,
      sellingPrice: 48000,
      stock: 35,
      minStock: 10,
      description: "Kopi bubuk sangrai medium roast",
      dailyBase: 5,
      trendFactor: 1.3,
    },
    {
      sku: "NM-MN-002",
      name: "Teh Melati Celup Box 50",
      category: "Minuman Kemasan",
      purchasePrice: 14500,
      sellingPrice: 21000,
      stock: 42,
      minStock: 12,
      description: "Teh melati aromatik isi 50 kantong",
      dailyBase: 4,
      trendFactor: 0.72,
    },
    {
      sku: "NM-MR-001",
      name: "Keripik Singkong Balado 200g",
      category: "Makanan Ringan",
      purchasePrice: 9500,
      sellingPrice: 16000,
      stock: 50,
      minStock: 15,
      description: "Keripik singkong renyah rasa balado",
      dailyBase: 6,
      trendFactor: 0.95,
    },
    {
      sku: "NM-PR-001",
      name: "Deterjen Cair Konsentrat 800ml",
      category: "Perlengkapan Rumah",
      purchasePrice: 18000,
      sellingPrice: 25500,
      stock: 28,
      minStock: 10,
      description: "Deterjen cair ramah mesin cuci",
      dailyBase: 2,
      trendFactor: 0.9,
    },
    {
      sku: "NM-PR-002",
      name: "Pengharum Ruangan Gel Lavender",
      category: "Perlengkapan Rumah",
      purchasePrice: 11000,
      sellingPrice: 17500,
      stock: 24,
      minStock: 5,
      description: "Pengharum ruangan gel tahan 30 hari (slow-moving sample)",
      dailyBase: 0,
      trendFactor: 1,
    },
  ];

  const createdProducts: Array<{
    id: string;
    sku: string;
    purchasePrice: number;
    sellingPrice: number;
    dailyBase: number;
    trendFactor: number;
    stock: number;
  }> = [];

  for (const p of productDefs) {
    const categoryId = categories.get(p.category);
    if (!categoryId) continue;

    const prod = await prisma.product.upsert({
      where: { userId_sku: { userId: user.id, sku: p.sku } },
      update: {},
      create: {
        userId: user.id,
        categoryId,
        name: p.name,
        sku: p.sku,
        purchasePrice: p.purchasePrice,
        sellingPrice: p.sellingPrice,
        stock: p.stock,
        minStock: p.minStock,
        description: p.description,
      },
    });
    createdProducts.push({
      id: prod.id,
      sku: prod.sku,
      purchasePrice: p.purchasePrice,
      sellingPrice: p.sellingPrice,
      dailyBase: p.dailyBase,
      trendFactor: p.trendFactor,
      stock: prod.stock,
    });
  }

  const existingSupplier = await prisma.supplier.findFirst({
    where: { userId: user.id, name: "PT Distribusi Pangan Jaya" },
  });
  const supplier =
    existingSupplier ??
    (await prisma.supplier.create({
      data: {
        userId: user.id,
        name: "PT Distribusi Pangan Jaya",
        contactName: "Rina Wijaya",
        phone: "081987654321",
        email: "order@panganjaya.co.id",
        address: "Jl. Raya Industri No. 45, Kediri, Jawa Timur",
        leadTimeDays: 4,
      },
    }));

  const existingSalesCount = await prisma.sale.count({ where: { userId: user.id } });
  if (existingSalesCount === 0) {
    const now = new Date();
    for (let daysAgo = 28; daysAgo >= 1; daysAgo--) {
      const saleDate = new Date(now);
      saleDate.setDate(now.getDate() - daysAgo);
      saleDate.setHours(14, 0, 0, 0);

      const itemsToCreate: Array<{
        productId: string;
        quantity: number;
        unitPrice: number;
        unitCost: number;
        subtotal: number;
        profit: number;
      }> = [];

      for (const prod of createdProducts) {
        if (prod.dailyBase <= 0) continue;
        const wave = ((daysAgo * 7 + prod.sku.charCodeAt(prod.sku.length - 1)) % 3) - 1;
        const isRecentHalf = daysAgo <= 14;
        const multiplier = isRecentHalf ? prod.trendFactor : 1.0;
        const qty = Math.max(1, Math.round(prod.dailyBase * multiplier + wave));

        const subtotal = qty * prod.sellingPrice;
        const cost = qty * prod.purchasePrice;
        itemsToCreate.push({
          productId: prod.id,
          quantity: qty,
          unitPrice: prod.sellingPrice,
          unitCost: prod.purchasePrice,
          subtotal,
          profit: subtotal - cost,
        });
      }

      const totalAmount = itemsToCreate.reduce((acc, i) => acc + i.subtotal, 0);
      const totalCost = itemsToCreate.reduce((acc, i) => acc + i.quantity * i.unitCost, 0);
      const grossProfit = totalAmount - totalCost;
      const dateStr = saleDate.toISOString().slice(0, 10).replace(/-/g, "");
      const invoiceNumber = `INV-${dateStr}-${String(29 - daysAgo).padStart(4, "0")}`;

      await prisma.sale.create({
        data: {
          userId: user.id,
          invoiceNumber,
          saleDate,
          totalAmount,
          totalCost,
          grossProfit,
          status: SaleStatus.COMPLETED,
          paymentMethod: daysAgo % 2 === 0 ? "QRIS" : "CASH",
          notes: "Transaksi penjualan harian (data seed development)",
          items: { create: itemsToCreate },
        },
      });
    }

    for (const prod of createdProducts) {
      await prisma.inventoryMovement.create({
        data: {
          userId: user.id,
          productId: prod.id,
          type: InventoryMovementType.IN,
          quantity: prod.stock,
          stockBefore: 0,
          stockAfter: prod.stock,
          referenceType: "INITIAL_SEED",
          reason: "Stok awal inventori development",
        },
      });
    }

    const firstProd = createdProducts[0];
    if (firstProd) {
      const poSubtotal = 50 * firstProd.purchasePrice;
      await prisma.purchaseOrder.create({
        data: {
          userId: user.id,
          supplierId: supplier.id,
          orderNumber: "PO-202612-0001",
          orderDate: new Date(now.getTime() - 10 * 86400000),
          expectedDate: new Date(now.getTime() - 6 * 86400000),
          receivedDate: new Date(now.getTime() - 6 * 86400000),
          totalAmount: poSubtotal,
          status: PurchaseOrderStatus.RECEIVED,
          notes: "Restock berkala bahan pokok",
          items: {
            create: [
              {
                productId: firstProd.id,
                quantity: 50,
                unitCost: firstProd.purchasePrice,
                subtotal: poSubtotal,
              },
            ],
          },
        },
      });
    }
  }

  console.log("Seeding selesai! Login demo: owner@niagamind.id / NiagaMind123!");
}

main()
  .catch((e) => {
    console.error("Gagal menjalankan seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
