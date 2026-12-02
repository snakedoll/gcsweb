import { describe, expect, it } from 'vitest';
import { legacyRedirect } from './legacy-routes';

const redirect = (url: string) => {
  const { pathname, searchParams } = new URL(url, 'http://localhost');
  return legacyRedirect(pathname, searchParams);
};

describe('옛 화면 주소 넘기기 (#104)', () => {
  it.each([
    ['/QRshop/@shop1234', '/qrshop/@shop1234'],
    ['/QRshop/%40shop1234', '/qrshop/@shop1234'],
    ['/QRshop/shop1234', '/qrshop/@shop1234'],
    ['/QRshop?storeSlug=shop1234', '/qrshop/@shop1234'],
    ['/QRshop/result?orderId=o1&storeSlug=shop1234', '/qrshop/@shop1234/orders/o1'],
    ['/QRshop/pay?orderId=o1&storeSlug=shop1234', '/qrshop/@shop1234/orders/o1/payment'],
    ['/QRshop/terms', '/qrshop/terms'],
    ['/QRshop', '/'],
    ['/QRshop/result', '/'],
    ['/QRshop/v1/pay?orderId=o1', '/'],
  ])('방문객 %s → %s', (from, to) => {
    expect(redirect(from)).toBe(to);
  });

  it.each([
    ['/sales-management', '/seller/home'],
    ['/sales-management/v2', '/seller/home'],
    ['/sales-management/v2?state=empty', '/seller/home?state=empty'],
    ['/sales-management/v2/store', '/seller/store'],
    ['/sales-management/v2/products', '/seller/products'],
    ['/sales-management/v2/products/new', '/seller/products/new'],
    ['/sales-management/v2/products/p1/edit', '/seller/products/p1/edit'],
    ['/sales-management/v2/pos?storeSlug=staffshop', '/seller/pos?storeSlug=staffshop'],
    ['/sales-management/v2/pos/edit', '/seller/pos/exposure'],
    ['/sales-management/v2/pos/add', '/seller/pos/exposure/add'],
    ['/sales-management/v2/pos/order-board', '/seller/pos'],
    ['/sales-management/v2/orders', '/seller/orders'],
    ['/sales-management/v2/analytics', '/seller/home'],
    ['/sales-management/v2/staff/join/code1', '/seller/staff/invite/code1'],
    ['/sales-management/store', '/seller/store'],
    ['/sales-management/inventory', '/seller/home'],
  ])('판매자 %s → %s', (from, to) => {
    expect(redirect(from)).toBe(to);
  });

  it('새 주소와 상관없는 주소는 넘기지 않는다', () => {
    expect(redirect('/qrshop/@shop1234')).toBeNull();
    expect(redirect('/seller/home')).toBeNull();
    expect(redirect('/shop')).toBeNull();
  });

  it('깨진 % 인코딩도 멈추지 않는다', () => {
    expect(redirect('/sales-management/v2/products/%E0%A4%A/edit')).toBe('/seller/products/%25E0%25A4%25A/edit');
  });
});
