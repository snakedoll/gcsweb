'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import ToastMessage from './ToastMessage';

const LEAVE_MS = 350;

interface TimedToastProps {
  message: string;
  onDone: () => void;
  durationMs?: number;
}

/**
 * 화면 맨 위에서 스르륵 내려왔다가 다시 올라가며 사라지는 알림.
 * 화면 위에 떠 있어서 아래 내용을 밀지 않는다. 같은 문구를 다시 띄우려면 key를 바꾼다.
 */
export default function TimedToast({ message, onDone, durationMs = 3000 }: TimedToastProps) {
  const [phase, setPhase] = useState<'enter' | 'shown' | 'leave'>('enter');
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    // 첫 프레임에 'enter' 모양이 그려진 뒤 바꿔야 내려오는 움직임이 보인다.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setPhase('shown'));
    });
    const leaveTimer = setTimeout(() => setPhase('leave'), durationMs - LEAVE_MS);
    const doneTimer = setTimeout(() => onDoneRef.current(), durationMs);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(leaveTimer);
      clearTimeout(doneTimer);
    };
  }, [durationMs]);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-3" role="status">
      <div
        className={cn(
          'w-full max-w-[343px] transition-[transform,opacity] duration-[350ms] motion-reduce:transform-none',
          phase === 'shown'
            ? 'translate-y-0 opacity-100 ease-[cubic-bezier(0.22,1,0.36,1)]'
            : '-translate-y-[calc(100%+12px)] opacity-0 ease-[cubic-bezier(0.55,0,1,0.45)]'
        )}
      >
        <ToastMessage message={message} className="shadow-[0px_4px_12px_rgba(0,0,0,0.12)]" />
      </div>
    </div>
  );
}
