import type { ReactNode } from 'react';

// pos/page.tsx는 클라이언트 컴포넌트라 탭 제목을 여기서 정한다.
export const metadata = { title: '현장 포스 | GCS' };

export default function PosLayout({ children }: { children: ReactNode }) {
  return children;
}
