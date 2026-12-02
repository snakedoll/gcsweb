'use client';

import { useEffect, useState } from 'react';
import OrdersPage from '@/components/sales-management/v2/orders/OrdersPage';
import { useRequiredSalesManagementV2Service } from '@/components/sales-management/v2/SalesManagementV2Provider';

export default function Page() {
  const service = useRequiredSalesManagementV2Service();
  const [storeOpenedAt, setStoreOpenedAt] = useState<string>();

  useEffect(() => {
    if (service.dataSource === 'api') return;
    let active = true;
    service.getStore().then(store => { if (active) setStoreOpenedAt(store?.createdAt); }).catch(() => {});
    return () => { active = false; };
  }, [service]);

  return <OrdersPage storeOpenedAt={storeOpenedAt} />;
}
