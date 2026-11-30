'use client';

import { useRouter } from 'next/navigation';
import Tab from '@/components/ui/button/Tab';

const TABS = [
  { key: 'members', label: '회원', href: '/admin/members' },
  { key: 'team', label: '팀', href: '/admin/team' },
] as const;

/** 사용자 관리(회원·팀) 화면 위 탭. 탭마다 원래 주소로 바꿔 들어간다. */
export default function UserManageTabs({ active }: { active: (typeof TABS)[number]['key'] }) {
  const router = useRouter();

  return (
    <div className="mx-auto grid w-full max-w-[375px] grid-cols-2 bg-neutral-3">
      {TABS.map((tab) => (
        <Tab
          key={tab.key}
          title={tab.label}
          active={active === tab.key}
          onClick={() => active !== tab.key && router.replace(tab.href)}
          className="w-full"
        />
      ))}
    </div>
  );
}
