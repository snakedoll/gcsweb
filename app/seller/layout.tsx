import { Suspense, type ReactNode } from 'react';
import type { Metadata } from 'next';
import SalesManagementV2Provider from '@/components/sales-management/v2/SalesManagementV2Provider';

export const metadata: Metadata = {
  title: '판매 관리 | GCS',
  description: '상점, 상품, 주문과 재고를 관리합니다.',
  robots: { index: false, follow: false },
};

export default function SellerLayout({ children }: { children: ReactNode }) {
  return <Suspense fallback={<p role="status">불러오는 중입니다.</p>}>
    <SalesManagementV2Provider>{children}</SalesManagementV2Provider>
  </Suspense>;
}
