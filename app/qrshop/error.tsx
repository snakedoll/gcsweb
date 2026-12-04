'use client';

import QrshopStateView from '@/components/qrshop/v2/QrshopStateView';

export default function QrshopError() {
  return <QrshopStateView icon="warning" title="오류가 발생했습니다." />;
}
