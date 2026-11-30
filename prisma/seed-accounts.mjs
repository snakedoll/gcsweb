// 테스트 계정 목록. 시드(prisma/seed.mjs), dev 배너(scripts/dev-banner.mjs), /dev/login 페이지가 함께 읽는다.
// 데이터만 둔다. 불러와도 DB에 접속하지 않는다.

export const TEST_PASSWORD = 'test1234'; // 로그인 규칙: 영문+숫자 8~20자

export const TEST_ACCOUNTS = [
  { email: 'admin@test.com', legacyEmail: 'admin@gcs.local', name: '관리자', nickname: 'local-admin', memberType: 2 },
  { email: 'user@test.com', legacyEmail: 'user@gcs.local', name: '일반회원', nickname: 'local-user', memberType: 0 },
  // QR샵 판매자: 판매 권한은 Store 보유 여부로 판단한다(isSeller와 무관).
  {
    email: 'seller@test.com',
    legacyEmail: 'seller@gcs.local',
    name: '판매자',
    nickname: 'local-seller',
    memberType: 0,
    store: { name: '테스트상점', storeSlug: 'teststore' },
  },
];

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

/** DATABASE_URL이 이 PC의 DB를 가리키는지. */
export function isLocalDatabaseUrl(raw) {
  if (!raw) return false;
  try {
    return LOCAL_HOSTS.has(new URL(raw).hostname);
  } catch {
    return false;
  }
}

/** /dev/login?as= 값. admin@test.com → admin */
export function accountKey(account) {
  return account.email.split('@')[0];
}
