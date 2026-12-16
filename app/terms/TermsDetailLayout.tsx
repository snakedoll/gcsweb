'use client';

import { useRouter } from 'next/navigation';
import { NavBar } from '@/components/layout';

type BodyBlock =
  | { type: 'chapter'; text: string }
  | { type: 'article'; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: { text: string; bullets: string[] }[] };

function normalizeLine(raw: string): string {
  const line = raw.trim();
  return line.replace(/^[①②③④⑤⑥⑦⑧⑨⑩]\s*/, '').trim();
}

function parseBodyBlocks(body: string): BodyBlock[] {
  const lines = body.split('\n').map(normalizeLine);
  const blocks: BodyBlock[] = [];

  let paragraphBuffer: string[] = [];
  let ulBuffer: string[] = [];
  let olBuffer: { text: string; bullets: string[] }[] = [];
  let lastStructured: 'paragraph' | 'ul' | 'ol' | null = null;

  const flushParagraph = () => {
    if (paragraphBuffer.length === 0) return;
    blocks.push({ type: 'paragraph', text: paragraphBuffer.join(' ') });
    paragraphBuffer = [];
  };

  const flushUl = () => {
    if (ulBuffer.length === 0) return;
    blocks.push({ type: 'ul', items: ulBuffer });
    ulBuffer = [];
  };

  const flushOl = () => {
    if (olBuffer.length === 0) return;
    blocks.push({ type: 'ol', items: olBuffer });
    olBuffer = [];
  };

  for (const line of lines) {
    if (!line) {
      flushParagraph();
      flushUl();
      flushOl();
      lastStructured = null;
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      flushParagraph();
      flushUl();
      olBuffer.push({ text: line.replace(/^\d+\.\s+/, '').trim(), bullets: [] });
      lastStructured = 'ol';
      continue;
    }

    if (/^제\s*\d+\s*장/.test(line)) {
      flushParagraph();
      flushUl();
      flushOl();
      blocks.push({ type: 'chapter', text: line });
      lastStructured = null;
      continue;
    }

    if (/^제\s*\d+\s*조/.test(line)) {
      flushParagraph();
      flushUl();
      flushOl();
      blocks.push({ type: 'article', text: line });
      lastStructured = null;
      continue;
    }

    if (line.startsWith('- ')) {
      flushParagraph();
      if (olBuffer.length > 0 && lastStructured === 'ol') {
        olBuffer[olBuffer.length - 1].bullets.push(line.slice(2).trim());
      } else {
        flushOl();
        ulBuffer.push(line.slice(2).trim());
        lastStructured = 'ul';
      }
      continue;
    }

    if (olBuffer.length > 0) flushOl();
    flushUl();
    paragraphBuffer.push(line);
    lastStructured = 'paragraph';
  }

  flushParagraph();
  flushUl();
  flushOl();

  return blocks;
}

interface TermsDetailLayoutProps {
  title: string;
  text: string;
  signup?: 'homepage' | 'privacy';
  onRetry?: () => void;
}

export default function TermsDetailLayout({ title, text, signup, onRetry }: TermsDetailLayoutProps) {
  const router = useRouter();

  return (
    <div className={signup ? 'min-h-dvh bg-neutral-3 md:flex md:flex-col md:bg-[#f1f1f1]' : 'flex min-h-screen w-full justify-center bg-neutral-3'}>
      {signup && <header className="hidden h-[58px] items-center gap-10 px-6 shadow-sm md:flex">
        <button type="button" aria-label="뒤로 가기" className="h-8 w-8" onClick={() => router.back()}>
          <span className="inline-block h-2 w-2 rotate-45 border-b border-l" />
        </button>
        <h1 className="typo-body-small-bold">{title}</h1>
      </header>}
      <div className={`mx-auto flex h-dvh w-full max-w-[375px] flex-col overflow-hidden bg-neutral-3 ${signup
        ? 'md:my-auto md:max-h-[calc(100dvh-98px)] md:max-w-[596px] md:rounded-[20px] md:bg-white md:px-[33px] md:pt-8 md:pb-[41px]' : ''}
        ${signup === 'homepage' ? 'md:h-[638px]' : signup === 'privacy' ? 'md:h-[816px]' : ''}`}>
        <div className={signup ? 'md:hidden' : undefined}><NavBar variant="title-back" title={title} /></div>

        <div className={'flex-1 min-h-0 rounded-t-[12px] bg-white px-4 pb-5 pt-5 ' + (signup ? 'md:px-0 md:pt-0' : '')}>
          <div className="h-full min-h-0 overflow-y-auto pr-1 [&::-webkit-scrollbar]:w-[4px] [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-[2px] [&::-webkit-scrollbar-thumb]:bg-[#d9d9d9]">
            <div className="break-keep text-neutral-9">
              {parseBodyBlocks(text).map((block, blockIndex, allBlocks) => {
                const isFirst = blockIndex === 0;
                const prevBlock = blockIndex > 0 ? allBlocks[blockIndex - 1] : null;

                if (block.type === 'chapter') {
                  return (
                    <h2
                      key={`chapter-${blockIndex}`}
                      className={`flex h-[29px] items-center justify-start text-[19px] font-bold leading-[1.55] text-neutral-9 ${
                        !isFirst ? 'mt-12' : ''
                      }`}
                    >
                      {block.text}
                    </h2>
                  );
                }

                if (block.type === 'article') {
                  return (
                    <h3
                      key={`article-${blockIndex}`}
                      className={`text-[15px] font-bold leading-[1.5] text-neutral-9 ${
                        prevBlock?.type === 'chapter' ? 'mt-6' : 'mt-3'
                      }`}
                    >
                      {block.text}
                    </h3>
                  );
                }

                if (block.type === 'paragraph') {
                  return (
                    <p
                      key={`p-${blockIndex}`}
                      className={`text-[13px] font-normal leading-[1.5] tracking-[-0.26px] text-neutral-9 ${
                        prevBlock?.type === 'article' || prevBlock?.type === 'paragraph' ? 'mt-3' : 'mt-3'
                      }`}
                    >
                      {block.text}
                    </p>
                  );
                }

                if (block.type === 'ul') {
                  return (
                    <ul
                      key={`ul-${blockIndex}`}
                      className="mt-3 list-disc space-y-1.5 pl-5 text-[13px] font-normal leading-[1.5] tracking-[-0.26px] text-neutral-9"
                    >
                      {block.items.map((item, itemIndex) => (
                        <li key={`ul-${blockIndex}-${itemIndex}`}>{item}</li>
                      ))}
                    </ul>
                  );
                }

                return (
                  <ol
                    key={`ol-${blockIndex}`}
                    className="mt-3 list-decimal space-y-2 pl-5 text-[13px] font-normal leading-[1.5] tracking-[-0.26px] text-neutral-9"
                  >
                    {block.items.map((item, itemIndex) => (
                      <li key={`ol-${blockIndex}-${itemIndex}`}>
                        <p>{item.text}</p>
                        {item.bullets.length > 0 ? (
                          <ul className="mt-1 list-disc space-y-1.5 pl-5">
                            {item.bullets.map((bullet, bulletIndex) => (
                              <li key={`ol-${blockIndex}-${itemIndex}-b-${bulletIndex}`}>{bullet}</li>
                            ))}
                          </ul>
                        ) : null}
                      </li>
                    ))}
                  </ol>
                );
              })}
              {onRetry && <button type="button" className="mt-4 underline" onClick={onRetry}>다시 시도</button>}
            </div>
          </div>
        </div>

        <div className={'bg-white px-4 pb-[50px] pt-[17px] ' + (signup ? 'md:p-0' : '')}>
          <button
            type="button"
            onClick={() => router.back()}
            className="typo-body-small-bold h-[55px] w-full rounded-lg bg-orange-5 text-neutral-2"
          >
            확인
          </button>
        </div>
      </div>
    </div>
  );
}
