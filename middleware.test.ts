// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { config, middleware } from './middleware';

vi.mock('next-auth/jwt', () => ({ getToken: vi.fn() }));

describe('판매관리 인증 경계', () => {
  beforeEach(() => vi.mocked(getToken).mockReset());
  afterEach(() => vi.unstubAllEnvs());

  it('판매자 화면과 옛 주소를 matcher에 포함한다', () => {
    expect(config.matcher).toEqual(expect.arrayContaining(['/seller/:path*', '/sales-management/:path*', '/QRshop/:path*']));
  });

  it('비로그인 사용자는 원래 경로와 query를 보존해 로그인으로 보낸다', async () => {
    vi.mocked(getToken).mockResolvedValue(null);
    const response = await middleware(new NextRequest('http://localhost:3000/seller/products?state=empty'));
    const location = new URL(response.headers.get('location')!);
    expect(location.pathname).toBe('/login');
    expect(location.searchParams.get('callbackUrl')).toBe('/seller/products?state=empty');
  });

  it('Mock 직원 초대 화면에서 세션을 조회하지 않는다', async () => {
    vi.stubEnv('NEXT_PUBLIC_SALES_MANAGEMENT_DATA_SOURCE', 'mock');
    const response = await middleware(new NextRequest('http://localhost:3000/seller/staff/invite/demo?preview=error'));
    expect(response.headers.get('x-middleware-next')).toBe('1');
    expect(getToken).not.toHaveBeenCalled();
  });

  it('API 직원 초대 화면에서 비로그인 사용자의 초대 경로를 보존한다', async () => {
    vi.stubEnv('NEXT_PUBLIC_SALES_MANAGEMENT_DATA_SOURCE', 'api');
    vi.mocked(getToken).mockResolvedValue(null);
    const response = await middleware(new NextRequest('http://localhost:3000/seller/staff/invite/code'));
    const location = new URL(response.headers.get('location')!);
    expect(location.pathname).toBe('/login');
    expect(location.searchParams.get('callbackUrl')).toBe('/seller/staff/invite/code');
  });

  it.each([undefined, '', '  '])('세션 ID가 %s이면 접근을 거절한다', async (id) => {
    vi.mocked(getToken).mockResolvedValue({ id, email: 'user@example.com' });
    const response = await middleware(new NextRequest('http://localhost:3000/seller/home'));
    expect(response.headers.get('location')).toContain('/login?callbackUrl=');
  });

  it.each(['user', 'admin'])('%s도 세션 ID가 있으면 접근한다', async (role) => {
    vi.mocked(getToken).mockResolvedValue({ id: 'user-1', role });
    const response = await middleware(new NextRequest('http://localhost:3000/seller/store'));
    expect(response.headers.get('x-middleware-next')).toBe('1');
  });

  it('방문객 QR샵은 토큰을 조회하지 않는다', async () => {
    const response = await middleware(new NextRequest('http://localhost:3000/qrshop/@shop1234'));
    expect(response.headers.get('x-middleware-next')).toBe('1');
    expect(getToken).not.toHaveBeenCalled();
  });

  it.each([
    ['/QRshop/@shop1234', '/qrshop/@shop1234'],
    ['/QRshop/result?orderId=o1&storeSlug=shop1234', '/qrshop/@shop1234/orders/o1'],
    ['/sales-management/v2/pos?storeSlug=staffshop', '/seller/pos?storeSlug=staffshop'],
  ])('옛 주소 %s는 로그인 확인 전에 %s로 영구 이동한다', async (from, to) => {
    const response = await middleware(new NextRequest(`http://localhost:3000${from}`));
    expect(response.status).toBe(308);
    const location = new URL(response.headers.get('location')!);
    expect(`${location.pathname}${location.search}`).toBe(to);
    expect(getToken).not.toHaveBeenCalled();
  });

  it('기존 admin 비로그인 리다이렉트를 유지한다', async () => {
    vi.mocked(getToken).mockResolvedValue(null);
    const response = await middleware(new NextRequest('http://localhost:3000/admin'));
    expect(response.headers.get('location')).toBe('http://localhost:3000/login');
  });
});
