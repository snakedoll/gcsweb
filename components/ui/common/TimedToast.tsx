'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { cn } from '@/lib/utils';

const DURATION_MS = 2500;
const LEAVE_MS = 350;
/** 퇴장이 끝나면 transitionend로 지운다. 이벤트가 오지 않을 때(백그라운드 탭 등)만 이 시간에 지운다. */
const REMOVE_FALLBACK_MS = DURATION_MS + 150;

interface TimedToastProps {
  message: string;
  onDone: () => void;
}

/**
 * 모바일 웹 공용 알림(Figma 「Toast Message」). 화면 맨 위에서 내려왔다가 다시 올라가며 사라진다.
 * 화면 위에 떠 있어서 아래 내용을 밀지 않는다. 화면에서는 useTimedToast로 띄운다.
 */
export default function TimedToast({ message, onDone }: TimedToastProps) {
  const [phase, setPhase] = useState<'enter' | 'shown' | 'leave'>('enter');
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const doneRef = useRef(false);
  const maskId = useId();

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDoneRef.current();
  }, []);

  useEffect(() => {
    // 첫 프레임에 'enter' 모양이 그려진 뒤 바꿔야 내려오는 움직임이 보인다.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setPhase('shown'));
    });
    const leaveTimer = setTimeout(() => setPhase('leave'), DURATION_MS - LEAVE_MS);
    const doneTimer = setTimeout(finish, REMOVE_FALLBACK_MS);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(leaveTimer);
      clearTimeout(doneTimer);
    };
  }, [finish]);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-[34px]" role="status">
      <div
        className={cn(
          'flex w-full max-w-[343px] items-center gap-3 rounded-lg bg-orange-5 p-3 shadow-[0px_4px_12px_rgba(0,0,0,0.12)]',
          'transition-[transform,opacity] duration-[350ms] motion-reduce:transform-none',
          phase === 'shown'
            ? 'translate-y-0 opacity-100 ease-[cubic-bezier(0.22,1,0.36,1)]'
            : '-translate-y-[calc(100%+34px)] opacity-0 ease-[cubic-bezier(0.55,0,1,0.45)]'
        )}
        // 동작 줄이기 설정에서도 opacity는 바뀌므로 opacity 끝을 기준으로 지운다.
        onTransitionEnd={(e) => {
          if (phase === 'leave' && e.target === e.currentTarget && e.propertyName === 'opacity') finish();
        }}
      >
        {/* i 모양을 뚫어 바탕색이 비쳐 보이게 한다. */}
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="shrink-0" aria-hidden>
          <mask id={maskId}>
            <rect width="24" height="24" fill="white" />
            <path d="M12 10V16" stroke="black" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="12" cy="7" r="1.2" fill="black" />
          </mask>
          <circle cx="12" cy="12" r="10" fill="white" mask={`url(#${maskId})`} />
        </svg>
        <p className="typo-body-small text-neutral-2">{message}</p>
      </div>
    </div>
  );
}

/** 알림 상태를 화면마다 만들지 않게 묶는다. 같은 문구도 다시 부르면 처음부터 다시 뜬다. */
export function useTimedToast() {
  const [current, setCurrent] = useState<{ id: number; message: string } | null>(null);
  const nextId = useRef(0);

  const showToast = useCallback((message: string) => {
    nextId.current += 1;
    setCurrent({ id: nextId.current, message });
  }, []);

  const toast = current ? (
    <TimedToast key={current.id} message={current.message} onDone={() => setCurrent(null)} />
  ) : null;

  return { toast, showToast };
}

/**
 * 주소의 ?toast=<키>에 맞는 문구를 띄우고 주소에서 지운다. 새로고침해도 다시 뜨지 않는다.
 * messages는 컴포넌트 밖 상수로 넘긴다.
 */
export function useToastFromQuery(messages: Record<string, string>, showToast: (message: string) => void) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const key = searchParams.get('toast');

  useEffect(() => {
    if (!key) return;
    const message = messages[key];
    if (message) showToast(message);

    const rest = new URLSearchParams(searchParams.toString());
    rest.delete('toast');
    const query = rest.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [key, messages, pathname, router, searchParams, showToast]);
}
