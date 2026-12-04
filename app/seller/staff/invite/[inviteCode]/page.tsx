import type { Metadata } from 'next';
import { ApiStaffInvitePage } from '@/components/seller/staff-invite/StaffInvitePage';

export const metadata: Metadata = {
  title: '직원 등록 요청 | GCS',
  robots: { index: false, follow: false },
};

export default function Page({ params }: { params: { inviteCode: string } }) {
  return <ApiStaffInvitePage key={params.inviteCode} inviteCode={params.inviteCode} />;
}
