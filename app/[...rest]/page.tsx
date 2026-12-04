import { notFound, redirect } from 'next/navigation';

// 사이트에 없는 화면 주소는 메인으로 보낸다. API 주소는 그대로 404.
export default function Page({ params }: { params: { rest: string[] } }) {
  if (params.rest[0] === 'api') notFound();
  redirect('/');
}
