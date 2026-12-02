import { Suspense } from 'react';
import { QrshopPayClient } from '@/components/qrshop/v2';
import { storeSlugFromParam } from '@/lib/routes';

export default function QrshopPaymentPage({ params }: { params: { storeSlug: string; orderId: string } }) {
  return (
    <Suspense fallback={<div className="flex min-h-dvh items-center justify-center typo-body-small text-neutral-8">결제 정보를 준비하는 중입니다.</div>}>
      <QrshopPayClient storeSlug={storeSlugFromParam(params.storeSlug)} orderId={params.orderId} />
    </Suspense>
  );
}
