import { Suspense } from 'react';
import { QrshopOrderClient } from '@/components/qrshop/v2';
import { storeSlugFromParam } from '@/lib/routes';

export default function QrshopStorePage({ params }: { params: { storeSlug: string } }) {
  return (
    <Suspense fallback={<div role="status">상품을 불러오는 중입니다.</div>}>
      <QrshopOrderClient storeSlug={storeSlugFromParam(params.storeSlug)} />
    </Suspense>
  );
}
