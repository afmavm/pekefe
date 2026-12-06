import { prisma } from '@/lib/prisma';
import { deductLocalProductStock } from '@/lib/jsonProductDb';

export interface OrderStockItem {
  id?: string;
  productId?: string;
  variantId?: string | null;
  variantSku?: string | null;
  sku?: string | null;
  name?: string;
  weight?: string;
  gramaj?: string;
  variant?: string;
  variantLabel?: string;
  quantity?: number;
}

export interface DeductOrderStockOptions {
  orderId: string;
  items: OrderStockItem[];
  source: 'CHECKOUT' | 'PAYTR_WEBHOOK' | 'PAYTR_CONFIRM' | 'ADMIN_ORDER';
  userEmail?: string;
}

function normalizeVariantText(val?: string | null): string {
  return String(val || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function resolveVariantLabelFromAttrs(v: any): string {
  let attrs = v?.attributes;
  if (typeof attrs === 'string') {
    try {
      attrs = JSON.parse(attrs);
    } catch {
      attrs = {};
    }
  }
  const size = String(attrs?.size || v?.size || '').trim();
  const color = String(attrs?.color || v?.color || '').trim();
  const name = String(attrs?.name || v?.name || '').trim();
  return [size, color, name].filter(Boolean).join(' ').trim();
}

/**
 * Tek merkezli ve idempotent (mükerrer korumalı) sipariş stok düşürme motoru.
 * Hem MySQL (Product.stock, ProductVariant.stock, StockLocation.stock, StockTransaction)
 * hem de yerel JSON ürün kataloğunu (data/products_db.json) senkronize günceller.
 */
export async function deductOrderStockOnce(
  options: DeductOrderStockOptions
): Promise<{ deductedCount: number; alreadyDeducted: boolean }> {
  const { orderId, items, source, userEmail } = options;
  const cleanOrderId = String(orderId || '').trim();
  if (!cleanOrderId || !Array.isArray(items) || items.length === 0) {
    return { deductedCount: 0, alreadyDeducted: false };
  }

  // 1. İdempotency kontrolü: Bu sipariş için daha önce SALE stok çıkışı yapılmış mı?
  try {
    const existingSaleTx = await prisma.stockTransaction.findFirst({
      where: {
        referenceId: cleanOrderId,
        type: 'SALE',
      },
      select: { id: true },
    });
    if (existingSaleTx) {
      return { deductedCount: 0, alreadyDeducted: true };
    }
  } catch (checkErr) {
    console.warn('[STOCK DEDUCT] Idempotency check warning:', checkErr);
  }

  let deductedCount = 0;

  for (const item of items) {
    const qty = Math.max(1, Math.floor(Number(item?.quantity || 1)));
    if (!Number.isFinite(qty) || qty <= 0) continue;

    // A) Yerel JSON ürün stoğunu (ana + varyant) düşür — tam item objesiyle
    try {
      deductLocalProductStock(item, qty);
    } catch (localErr) {
      console.warn('[STOCK DEDUCT] Local JSON stock warn:', localErr);
    }

    // B) MySQL Prisma üzerinde ana stok, varyant stoğu, depo lokasyonu ve hareket kaydı
    try {
      const rawStr = String(item.productId || item.id || '').trim();
      const candidateIds: string[] = [];
      const candidateSkus: string[] = [];

      if (item.productId && String(item.productId).trim()) {
        candidateIds.push(String(item.productId).trim());
      }
      if (rawStr) {
        candidateIds.push(rawStr);
        if (rawStr.includes('__')) {
          const prefix = rawStr.split('__')[0].trim();
          if (prefix) candidateIds.push(prefix);
        } else if (rawStr.includes('_')) {
          const prefix = rawStr.split('_')[0].trim();
          if (prefix) candidateIds.push(prefix);
        }
      }
      if (item.sku && String(item.sku).trim()) {
        candidateSkus.push(String(item.sku).trim());
      }

      let dbProd: any = null;
      if (candidateIds.length > 0 || candidateSkus.length > 0) {
        dbProd = await prisma.product.findFirst({
          where: {
            OR: [
              ...candidateIds.map((id) => ({ id })),
              ...candidateIds.map((sku) => ({ sku })),
              ...candidateSkus.map((sku) => ({ sku })),
            ],
          },
          include: { variants: true },
        });
      }

      if (!dbProd && item.name && String(item.name).trim()) {
        const rawName = String(item.name).trim();
        const cleanName = rawName.replace(/\s*\([^)]*\)/gi, '').trim();
        if (cleanName) {
          dbProd = await prisma.product.findFirst({
            where: {
              OR: [
                { name: { equals: cleanName } },
                { name: { equals: rawName } },
                { name: { contains: cleanName } },
              ],
            },
            include: { variants: true },
          });
        }
      }

      if (!dbProd) {
        console.warn('[STOCK DEDUCT] Prisma product not found for item:', item);
        continue;
      }

      // 1. Ana ürün stoğunu negatif olmayacak şekilde düşür
      const nextMainStock = Math.max(0, Number(dbProd.stock || 0) - qty);
      await prisma.product.update({
        where: { id: dbProd.id },
        data: { stock: nextMainStock },
      });

      // 2. Varyant stoğunu (500g / 1kg vb.) düşür
      const targetVarId =
        (item.variantId && String(item.variantId).trim()) ||
        (rawStr.includes('__') ? rawStr.split('__')[1]?.trim() : '') ||
        (rawStr.includes('_') ? rawStr.split('_')[1]?.trim() : '');
      const targetVarSku = String(item.variantSku || item.sku || '').trim();
      const targetLabel = normalizeVariantText(
        item.variantLabel || item.weight || item.gramaj || item.variant || ''
      );

      if (Array.isArray(dbProd.variants) && dbProd.variants.length > 0) {
        let matchedVariant = dbProd.variants.find((v: any) => {
          if (targetVarId && String(v.id) === targetVarId) return true;
          if (targetVarSku && v.sku && String(v.sku).trim() === targetVarSku) return true;
          return false;
        });

        if (!matchedVariant && targetLabel) {
          matchedVariant = dbProd.variants.find((v: any) => {
            const vLabel = normalizeVariantText(resolveVariantLabelFromAttrs(v));
            return vLabel && (vLabel === targetLabel || vLabel.includes(targetLabel) || targetLabel.includes(vLabel));
          });
        }

        if (matchedVariant) {
          const nextVarStock = Math.max(0, Number(matchedVariant.stock || 0) - qty);
          await prisma.productVariant.update({
            where: { id: matchedVariant.id },
            data: { stock: nextVarStock },
          });
        }
      }

      // 3. Depo lokasyon stoğunu düşür
      let deductedWarehouseId: string | undefined;
      try {
        const loc = await prisma.stockLocation.findFirst({
          where: { productId: dbProd.id },
          orderBy: { stock: 'desc' },
        });
        if (loc) {
          const nextLocStock = Math.max(0, Number(loc.stock || 0) - qty);
          await prisma.stockLocation.update({
            where: { id: loc.id },
            data: { stock: nextLocStock },
          });
          deductedWarehouseId = loc.warehouseId;
        }
      } catch {}

      // 4. Stok çıkış hareketi (StockTransaction) oluştur
      await prisma.stockTransaction.create({
        data: {
          productId: dbProd.id,
          warehouseId: deductedWarehouseId,
          type: 'SALE',
          quantity: -qty,
          description: `Sipariş Stok Çıkışı (#${cleanOrderId})`,
          moduleSource: source,
          referenceId: cleanOrderId,
          userEmail:
            userEmail && userEmail !== 'guest@nexab2b.com' ? userEmail : undefined,
        },
      });

      deductedCount += 1;
      console.log(
        `[STOCK DEDUCT] ${source} #${cleanOrderId}: "${dbProd.name}" -${qty} -> ${nextMainStock}`
      );
    } catch (dbErr) {
      console.error(`[STOCK DEDUCT ERROR] ${source} #${cleanOrderId}:`, dbErr);
    }
  }

  return { deductedCount, alreadyDeducted: false };
}
