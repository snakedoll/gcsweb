/**
 * 사이트 주소(예: https://www.gcsweb.kr). 밖으로 내보내는 링크는 이것으로 만든다.
 * request.url은 Railway 프록시 뒤에서 localhost가 되므로 쓰지 않는다.
 */
export function getSiteOrigin(): string {
  const origin = process.env.NEXTAUTH_URL?.trim();
  if (origin) return origin.replace(/\/+$/, '');
  // 운영에서 비어 있으면 localhost 링크가 퍼지지 않게 막는다.
  if (process.env.NODE_ENV === 'production') {
    throw new Error('NEXTAUTH_URL is not set.');
  }
  return 'http://localhost:3000';
}
