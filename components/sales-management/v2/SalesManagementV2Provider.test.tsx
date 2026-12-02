import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { createStoreApiService } from '@/lib/services/sales-management-store-api-service';
import { createMockLandingV2Service } from '@/lib/mocks/sales-management-landing-v2-service';
import SalesManagementV2Provider from './SalesManagementV2Provider';
import { usePosSession } from './pos/PosProvider';
import type { PosStaffService } from '@/lib/services/pos-staff-service';

const route = vi.hoisted(() => ({ pathname: '/seller/pos', search: '' }));
vi.mock('next/navigation', () => ({ usePathname: () => route.pathname, useSearchParams: () => new URLSearchParams(route.search) }));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); route.search = ''; });

it.each(['/seller/pos', '/seller/pos/exposure', '/seller/pos/exposure/add', '/seller/orders'])(
  'API의 %s에서 지정한 상점까지 권한과 서비스가 연결된다', async pathname => {
    route.pathname = pathname;
    route.search = 'storeSlug=staffshop';
    const fetcher = vi.fn().mockImplementation(() => Response.json({ status: 'success', data: {
      role: 'STAFF', store: { storeId: 'store1', name: '직원 상점', storeSlug: 'staffshop' },
    } }));
    vi.stubGlobal('fetch', fetcher);
    function Probe() {
      const session = usePosSession();
      return <p>{session?.role}/{session?.storeSlug}/{session?.service.dataSource}/{session?.ordersService?.dataSource}</p>;
    }
    render(<SalesManagementV2Provider service={createStoreApiService()}><Probe /></SalesManagementV2Provider>);
    await waitFor(() => expect(screen.getByText('STAFF/staffshop/api/api')).toBeInTheDocument());
    expect(fetcher).toHaveBeenCalledWith('/api/v2/seller/staff/me?storeSlug=staffshop', expect.anything());
  }
);

it('상품 관리 화면은 현장 운영 권한을 확인하지 않고 연다', () => {
  route.pathname = '/seller/products';
  const fetcher = vi.fn();
  vi.stubGlobal('fetch', fetcher);
  render(<SalesManagementV2Provider service={createMockLandingV2Service()}><p>상품 관리 화면</p></SalesManagementV2Provider>);
  expect(screen.getByText('상품 관리 화면')).toBeInTheDocument();
  expect(fetcher).not.toHaveBeenCalled();
});

it('POS와 주문조회 이동 시 같은 직원 Service를 유지한다', async () => {
  vi.stubGlobal('fetch', vi.fn().mockImplementation(() => Response.json({ status: 'success', data: {
    role: 'OWNER', store: { storeId: 'store1', name: '내 상점', storeSlug: 'myshop' },
  } })));
  const service = createStoreApiService();
  let staff: PosStaffService | undefined;
  function Probe() { staff = usePosSession()?.staffService; return <p>운영 화면</p>; }
  route.pathname = '/seller/pos';
  const view = render(<SalesManagementV2Provider service={service}><Probe /></SalesManagementV2Provider>);
  await waitFor(() => expect(staff).toBeDefined());
  const original = staff;
  route.pathname = '/seller/orders';
  view.rerender(<SalesManagementV2Provider service={service}><Probe /></SalesManagementV2Provider>);
  expect(staff).toBe(original);
});
