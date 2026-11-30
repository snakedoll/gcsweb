'use client';

import { getSession, signIn } from 'next-auth/react';
import { useEffect, useRef, useState } from 'react';

interface DevLoginProps {
  email: string;
  password: string;
  home: string;
}

export default function DevLogin({ email, password, home }: DevLoginProps) {
  const [failed, setFailed] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return; // StrictMode에서 두 번 로그인하지 않게
    started.current = true;
    // CSRF 확인에 걸려도 signIn은 ok를 돌려줄 수 있어, 세션이 생겼는지 직접 본다.
    const tryLogin = async () => {
      const result = await signIn('credentials', { email, password, redirect: false });
      if (!result?.ok || result.error) return false;
      return (await getSession())?.user?.email === email;
    };
    (async () => {
      if ((await tryLogin()) || (await tryLogin())) window.location.replace(home);
      else setFailed(true);
    })().catch(() => setFailed(true));
  }, [email, password, home]);

  return (
    <main className="mx-auto max-w-md p-6 text-sm">
      {failed ? (
        <p>
          {email} 로그인 실패. 테스트 계정이 없으면 터미널에서 <code>npx prisma db seed</code> 를 실행한 뒤
          새로고침하세요.
        </p>
      ) : (
        <p>{email} 계정으로 로그인하는 중…</p>
      )}
    </main>
  );
}
