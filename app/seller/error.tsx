'use client';

import SellerStateView from '@/components/seller/SellerStateView';

export default function SellerError() {
  return <SellerStateView message="오류가 발생했습니다." alert />;
}
