'use client';

import { useEffect, useState } from 'react';
import TermsDetailLayout from './TermsDetailLayout';

type Term = { mainTitle?: string; subTitle?: string; body?: string };

export default function PublishedTerms({ type }: { type: 'homepage' | 'privacy' }) {
  const [text, setText] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch('/api/v1/terms?type=' + type, { signal: controller.signal });
        if (!response.ok) throw new Error();
        const json = await response.json();
        if (json.status !== 'success' || !Array.isArray(json.data)) throw new Error();
        const body = json.data.map((item: Term) =>
          [item.mainTitle, item.subTitle, item.body].filter(Boolean).join('\n')
        ).join('\n\n').trim();
        if (!controller.signal.aborted) setText(body);
      } catch {
        if (!controller.signal.aborted) setText('');
      }
    }
    void load();
    return () => controller.abort();
  }, [type, attempt]);

  return <TermsDetailLayout signup={type}
    title={type === 'homepage' ? '홈페이지 이용약관' : '개인정보처리방침'}
    text={text === null ? '약관을 불러오는 중입니다.' : text || '약관 내용을 불러올 수 없습니다.'}
    onRetry={text === '' ? () => { setText(null); setAttempt(value => value + 1); } : undefined} />;
}
