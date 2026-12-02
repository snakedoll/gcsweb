/**
 * 화면 주소. 판매자(로그인)는 /seller, 방문객(QR)은 /qrshop/@{상점아이디}.
 * API 주소(/api/v2/seller, /api/v2/qrshop/stores/{storeSlug})와 이름이 대응되게 둔다.
 */

const segment = encodeURIComponent;

export const sellerRoutes = {
  home: '/seller/home',
  store: '/seller/store',
  products: '/seller/products',
  newProduct: '/seller/products/new',
  editProduct: (productId: string) => `/seller/products/${segment(productId)}/edit`,
  pos: '/seller/pos',
  exposure: '/seller/pos/exposure',
  exposureAdd: '/seller/pos/exposure/add',
  orders: '/seller/orders',
  staffInvite: (inviteCode: string) => `/seller/staff/invite/${segment(inviteCode)}`,
} as const;

export const qrshopRoutes = {
  store: (storeSlug: string) => `/qrshop/@${segment(storeSlug)}`,
  order: (storeSlug: string, orderId: string) => `${qrshopRoutes.store(storeSlug)}/orders/${segment(orderId)}`,
  payment: (storeSlug: string, orderId: string) => `${qrshopRoutes.order(storeSlug, orderId)}/payment`,
  terms: '/qrshop/terms',
} as const;

/** 방문객 주소의 [storeSlug] 값에서 앞의 @를 뗀다. Next는 @를 %40으로 넘기기도 한다. */
export function storeSlugFromParam(value: string): string {
  return value.replace(/^(?:@|%40)/, '');
}
