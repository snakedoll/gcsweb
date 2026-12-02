import { Suspense } from 'react';
import { QrshopResultClient } from '@/components/qrshop/v2';
import { storeSlugFromParam } from '@/lib/routes';

export default function QrshopOrderResultPage({ params }: { params: { storeSlug: string; orderId: string } }) {
  return (
    <Suspense fallback={<div className="flex min-h-dvh items-center justify-center typo-body-small text-neutral-8">주문 결과를 확인하는 중입니다.</div>}>
      <QrshopResultClient storeSlug={storeSlugFromParam(params.storeSlug)} orderId={params.orderId} />
    </Suspense>
  );
}
