import Link from 'next/link';
import { notFound } from 'next/navigation';
import { TEST_ACCOUNTS, TEST_PASSWORD, accountKey } from '@/prisma/seed-accounts.mjs';
import DevLogin from './DevLogin';

// 로컬 개발용 바로 로그인. 운영에서는 없는 페이지다(운영 DB에는 시드 계정도 없다).
export const dynamic = 'force-dynamic';

export default function DevLoginPage({ searchParams }: { searchParams: { as?: string | string[] } }) {
  if (process.env.NODE_ENV === 'production') notFound();

  const as = typeof searchParams.as === 'string' ? searchParams.as : '';
  const account = TEST_ACCOUNTS.find((item) => accountKey(item) === as);

  if (!account) {
    return (
      <main className="mx-auto max-w-md p-6 text-sm">
        <p>알 수 없는 계정: {as || '(없음)'}</p>
        <p className="mt-2 flex gap-2">
          {TEST_ACCOUNTS.map((item) => (
            <Link key={item.email} href={`/dev/login?as=${accountKey(item)}`} className="underline">
              {accountKey(item)}
            </Link>
          ))}
        </p>
      </main>
    );
  }

  return <DevLogin email={account.email} password={TEST_PASSWORD} home={account.memberType === 2 ? '/admin' : '/'} />;
}
