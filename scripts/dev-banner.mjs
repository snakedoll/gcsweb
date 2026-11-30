// npm run dev 시작 때 테스트 계정과 바로 로그인 링크를 보여 준다. DB가 로컬일 때만.
// 어떤 오류가 나도 개발 서버 시작을 막지 않는다.

/** 한글은 터미널에서 두 칸을 차지한다. */
function padWide(text, width) {
  const visible = [...text].reduce((sum, ch) => sum + (/[ᄀ-ￜ]/.test(ch) ? 2 : 1), 0);
  return text + ' '.repeat(Math.max(0, width - visible));
}

try {
  try {
    process.loadEnvFile('.env');
  } catch {
    // .env가 없으면 셸 환경변수만 본다.
  }

  const { TEST_ACCOUNTS, accountKey, isLocalDatabaseUrl } = await import('../prisma/seed-accounts.mjs');

  if (isLocalDatabaseUrl(process.env.DATABASE_URL)) {
    const origin = `http://localhost:${process.env.PORT || 3000}`;
    const rule = '─'.repeat(72);
    const rows = TEST_ACCOUNTS.map((account) => {
      const store = account.store ? `  (상점 @${account.store.storeSlug})` : '';
      return `   ${padWide(account.name, 10)}${account.email.padEnd(18)}${origin}/dev/login?as=${accountKey(account)}${store}`;
    });
    console.log(
      [rule, ' 테스트 계정 (로컬 DB) · 비밀번호는 prisma/seed.mjs 참고', ...rows, ' 계정이 없으면: npx prisma db seed', rule].join('\n'),
    );
  }
} catch {
  // 배너는 편의 기능이다.
}
