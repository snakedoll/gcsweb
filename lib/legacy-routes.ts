import { qrshopRoutes, sellerRoutes, storeSlugFromParam } from '@/lib/routes';

/**
 * 옛 화면 주소(#104 이전)를 새 주소로 바꾼다. 인쇄된 QR(/QRshop/@상점)과 공유된 링크가 계속 열리게 한다.
 * 옮길 곳이 없으면 null. 결과는 경로와 쿼리만 담는다.
 */
export function legacyRedirect(pathname: string, search: URLSearchParams): string | null {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/QRshop' || path.startsWith('/QRshop/')) return qrshopRedirect(path, search);
  if (path === '/sales-management' || path.startsWith('/sales-management/')) return sellerRedirect(path, search);
  return null;
}

function qrshopRedirect(path: string, search: URLSearchParams): string {
  const rest = path.slice('/QRshop'.length);
  const storeSlug = search.get('storeSlug');
  const orderId = search.get('orderId');
  if (rest === '/terms') return qrshopRoutes.terms;
  if (rest === '/result' && storeSlug && orderId) return qrshopRoutes.order(storeSlug, orderId);
  if (rest === '/pay' && storeSlug && orderId) return qrshopRoutes.payment(storeSlug, orderId);
  const storeMatch = /^\/((?:@|%40)?[^/]+)$/.exec(rest);
  if (storeMatch && !['result', 'pay', 'terms', 'v1'].includes(storeMatch[1])) {
    return qrshopRoutes.store(storeSlugFromParam(storeMatch[1]));
  }
  if (rest === '' && storeSlug) return qrshopRoutes.store(storeSlug);
  return '/';
}

const SELLER_PATHS: [RegExp, (match: RegExpExecArray) => string][] = [
  [/^\/sales-management\/v2\/store$/, () => sellerRoutes.store],
  [/^\/sales-management\/v2\/products$/, () => sellerRoutes.products],
  [/^\/sales-management\/v2\/products\/new$/, () => sellerRoutes.newProduct],
  [/^\/sales-management\/v2\/products\/([^/]+)\/edit$/, (match) => sellerRoutes.editProduct(decodeSegment(match[1]))],
  [/^\/sales-management\/v2\/pos$/, () => sellerRoutes.pos],
  [/^\/sales-management\/v2\/pos\/edit$/, () => sellerRoutes.exposure],
  [/^\/sales-management\/v2\/pos\/add$/, () => sellerRoutes.exposureAdd],
  [/^\/sales-management\/v2\/pos\/order-board$/, () => sellerRoutes.pos],
  [/^\/sales-management\/v2\/orders$/, () => sellerRoutes.orders],
  [/^\/sales-management\/v2\/staff\/join\/([^/]+)$/, (match) => sellerRoutes.staffInvite(decodeSegment(match[1]))],
  [/^\/sales-management\/store$/, () => sellerRoutes.store],
  [/^\/sales-management\/products$/, () => sellerRoutes.products],
];

function sellerRedirect(path: string, search: URLSearchParams): string {
  for (const [pattern, build] of SELLER_PATHS) {
    const match = pattern.exec(path);
    if (match) return withQuery(build(match), search);
  }
  return withQuery(sellerRoutes.home, search);
}

/** 주소의 % 인코딩이 깨져 있어도 넘기기가 멈추지 않게 원래 값을 쓴다. */
function decodeSegment(value: string): string {
  try { return decodeURIComponent(value); } catch { return value; }
}

function withQuery(path: string, search: URLSearchParams): string {
  const query = search.toString();
  return query ? `${path}?${query}` : path;
}
