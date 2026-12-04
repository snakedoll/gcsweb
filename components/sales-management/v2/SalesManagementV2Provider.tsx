'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import Button from '@/components/ui/button/Button';
import PosProvider from './pos/PosProvider';
import { operationalTitles } from './pos/PosHeader';
import SellerStateView from './SellerStateView';
import { createPosApiService } from '@/lib/services/pos-api-service';
import { createOrdersApiService } from '@/lib/services/orders-api-service';
import { createPosStaffApiService, getOperationalStoreRole } from '@/lib/services/pos-staff-api-service';
import { usePathname, useSearchParams } from 'next/navigation';
import { sellerRoutes } from '@/lib/routes';
import { createStoreApiService } from '@/lib/services/sales-management-store-api-service';
import type { SalesManagementV2Service } from '@/lib/services/sales-management-service';

const ServiceContext = createContext<SalesManagementV2Service | null>(null);

export default function SalesManagementV2Provider({ children, service }: { children: ReactNode; service?: SalesManagementV2Service }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  // Owned by the client layout: shared across seller navigation, reset on a full reload.
  const [activeService] = useState(() => service ?? createStoreApiService());
  const operational = pathname === sellerRoutes.orders || pathname === sellerRoutes.pos ||
    pathname?.startsWith(`${sellerRoutes.pos}/`);
  const storeSlug = searchParams.get('storeSlug') ?? undefined;

  return <ServiceContext.Provider value={activeService}>
    {operational ? <OperationalApiProvider key={storeSlug === undefined ? 'owner' : `store:${storeSlug}`} storeSlug={storeSlug}
      title={pathname === sellerRoutes.orders ? operationalTitles.orders : operationalTitles.pos}>
      {children}
    </OperationalApiProvider> : children}
  </ServiceContext.Provider>;
}

type OperationalAccess = Awaited<ReturnType<typeof getOperationalStoreRole>>;

function OperationalApiProvider({ children, storeSlug, title }: { children: ReactNode; storeSlug?: string; title: string }) {
  const [access, setAccess] = useState<OperationalAccess | undefined>(undefined);
  const [loadError, setLoadError] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setLoadError(false);
    getOperationalStoreRole(storeSlug).then(value => { if (active) setAccess(value); })
      .catch(() => { if (active) setLoadError(true); });
    return () => { active = false; };
  }, [storeSlug, retry]);

  if (loadError) return <SellerStateView title={title} message="현장 운영 권한을 확인하지 못했습니다." alert>
    <Button type="button" color="white" size="s" onClick={() => setRetry(attempt => attempt + 1)}>다시 확인</Button>
  </SellerStateView>;
  if (access === undefined) return <SellerStateView title={title} message="현장 운영 권한을 확인하는 중입니다." />;
  if (!access) return <SellerStateView title={title} message="현장 운영 권한이 있는 상점이 없습니다." />;

  return <AuthorizedOperationalProvider role={access.role} storeId={access.store.storeId} storeSlug={storeSlug}>
    {children}
  </AuthorizedOperationalProvider>;
}

function AuthorizedOperationalProvider({ children, role, storeId, storeSlug }: {
  children: ReactNode; role: 'OWNER' | 'STAFF'; storeId: string; storeSlug?: string;
}) {
  const [services] = useState(() => ({
    pos: createPosApiService(storeSlug, storeId),
    orders: createOrdersApiService(storeSlug),
    staff: createPosStaffApiService(),
  }));
  return <PosProvider service={services.pos} ordersService={services.orders} staffService={services.staff}
    role={role} storeSlug={storeSlug}>{children}</PosProvider>;
}

export function useSalesManagementV2Service() { return useContext(ServiceContext); }

export function useRequiredSalesManagementV2Service() {
  const service = useSalesManagementV2Service();
  if (!service) throw new Error('상품 관리 v2 Provider가 필요합니다.');
  return service;
}
