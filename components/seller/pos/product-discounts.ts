import type { PosCartLine } from '@/lib/services/pos-service';
import type { SalesProduct } from '@/types/seller';

export type Discount = { unit: '원' | '%'; value: number };
export type ProductDiscounts = Map<string, Discount>;

export function validDiscount(rule: Discount, price: number) {
  if (!Number.isSafeInteger(rule?.value)) return false;
  if (rule.unit === '%') return rule.value > 0 && rule.value <= 100;
  return rule.unit === '원' && rule.value >= 100 && rule.value <= price;
}

export function discountedLine(line: PosCartLine, rule?: Discount): PosCartLine {
  if (!rule || !validDiscount(rule, line.unitPrice)) return { ...line, discountAmount: undefined };
  const reduction = rule.unit === '%' ? Math.floor(line.unitPrice * rule.value / 100) : rule.value;
  return { ...line, discountAmount: reduction * line.quantity };
}

// Browser-only preview until the server can share product discounts with QRshop.
const storageKey = (storeId: string) => 'gcsweb:pos:discounts:' + storeId;

export function loadDiscounts(products: SalesProduct[]): ProductDiscounts {
  const storeId = products[0]?.storeId;
  const result: ProductDiscounts = new Map();
  if (!storeId || process.env.NEXT_PUBLIC_POS_DISCOUNT !== 'true') return result;
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey(storeId)) ?? '{}');
    for (const product of products) {
      const rule = saved?.[product.id];
      if (rule && validDiscount(rule, product.price)) result.set(product.id, rule);
    }
  } catch { /* Storage can be disabled. Keep the in-memory preview usable. */ }
  return result;
}

export function saveDiscounts(storeId: string | undefined, rules: ProductDiscounts) {
  if (!storeId || process.env.NEXT_PUBLIC_POS_DISCOUNT !== 'true') return;
  try {
    localStorage.setItem(storageKey(storeId), JSON.stringify(Object.fromEntries(rules)));
  } catch { /* In-memory only in private browsing. */ }
}
