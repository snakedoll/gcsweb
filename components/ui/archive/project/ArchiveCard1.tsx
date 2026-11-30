'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import ArchiveCardName from './ArchiveCardName';

/** 이만큼 이상 가로로 밀면 이전·다음 카드로 넘긴다. */
const SWIPE_THRESHOLD_PX = 40;
const ARROW_SIZE_PX = 24;
/** 재기 전 기본값: 사진 269px 너비, 4:5 비율(336px 높이)일 때의 가운데 */
const DEFAULT_ARROW_OFFSET_PX = (269 * 1.25) / 2 - ARROW_SIZE_PX / 2;

interface ArchiveCard1Props {
  className?: string;
  title?: string;
  subtitle?: string;
  imageSrc?: string;
  imageAlt?: string;
  cardAriaLabel?: string;
  onCardClick?: () => void;
  onPrevClick?: () => void;
  onNextClick?: () => void;
  disablePrev?: boolean;
  disableNext?: boolean;
}

function ArrowButton({
  direction,
  onClick,
  disabled,
  offsetTop,
}: {
  direction: 'left' | 'right';
  onClick?: () => void;
  disabled?: boolean;
  /** 사진 세로 가운데에 오도록 띄우는 위쪽 여백(px) */
  offsetTop: number;
}) {
  const isLeft = direction === 'left';
  const iconPath = isLeft
    ? '/assets/icons/arrow/filled/Iconex/Filled/Left 2.svg'
    : '/assets/icons/arrow/filled/Iconex/Filled/Right 2.svg';

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={isLeft ? '\uC774\uC804 \uCE74\uB4DC' : '\uB2E4\uC74C \uCE74\uB4DC'}
      data-role="archive-card-arrow"
      style={{ marginTop: offsetTop }}
      className={cn(
        'flex h-6 w-6 shrink-0 items-center justify-center transition',
        disabled ? 'text-neutral-6' : 'text-orange-5'
      )}
    >
      <span
        aria-hidden
        className="block h-6 w-6 bg-current"
        style={{
          WebkitMaskImage: `url("${iconPath}")`,
          maskImage: `url("${iconPath}")`,
          WebkitMaskRepeat: 'no-repeat',
          maskRepeat: 'no-repeat',
          WebkitMaskPosition: 'center',
          maskPosition: 'center',
          WebkitMaskSize: '24px 24px',
          maskSize: '24px 24px',
        }}
      />
    </button>
  );
}

export default function ArchiveCard1({
  className,
  title = '\uC18C\uC7A5 \uC774\uC0C1\uC758 \uD65C\uC6A9 \uAC00\uCE58\uB97C \uB9CC\uB4E4\uB2E4',
  subtitle = '\uC720\uB791',
  imageSrc,
  imageAlt,
  cardAriaLabel,
  onCardClick,
  onPrevClick,
  onNextClick,
  disablePrev = false,
  disableNext = false,
}: ArchiveCard1Props) {
  const CardContentWrapper = onCardClick ? 'button' : 'div';
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const photoRef = useRef<HTMLDivElement>(null);
  // 화살표(24px)를 사진 세로 가운데에 둔다. 사진 크기는 화면 너비에 따라 바뀌므로 재서 맞춘다.
  const [arrowOffset, setArrowOffset] = useState(DEFAULT_ARROW_OFFSET_PX);

  useEffect(() => {
    const photo = photoRef.current;
    if (!photo) return;
    const update = () => setArrowOffset(Math.max(0, photo.offsetHeight / 2 - ARROW_SIZE_PX / 2));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(photo);
    return () => observer.disconnect();
  }, []);

  const handleTouchStart = (event: React.TouchEvent) => {
    const touch = event.touches[0];
    touchStart.current = { x: touch.clientX, y: touch.clientY };
    swiped.current = false;
  };

  const handleTouchEnd = (event: React.TouchEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    // 가로로 충분히 밀었을 때만 넘긴다. 세로 스크롤은 그대로 둔다.
    if (Math.abs(dx) < SWIPE_THRESHOLD_PX || Math.abs(dx) <= Math.abs(dy)) return;
    swiped.current = true;
    if (dx < 0 && !disableNext) onNextClick?.();
    if (dx > 0 && !disablePrev) onPrevClick?.();
  };

  return (
    <div
      className={cn('flex touch-pan-y items-start justify-between bg-white px-4 py-7', className)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onClickCapture={(event) => {
        // 스와이프 끝에 따라오는 클릭으로 상세 페이지가 열리지 않게 막는다.
        if (!swiped.current) return;
        swiped.current = false;
        event.preventDefault();
        event.stopPropagation();
      }}
    >
      <ArrowButton direction="left" onClick={onPrevClick} disabled={disablePrev} offsetTop={arrowOffset} />

      <CardContentWrapper
        {...(onCardClick
          ? {
              type: 'button' as const,
              onClick: onCardClick,
              'aria-label': cardAriaLabel ?? `${title} 상세 보기`,
            }
          : {})}
        className={cn(
          'flex w-[269px] flex-col items-start gap-4',
          onCardClick && 'text-left'
        )}
      >
        <div ref={photoRef} className="relative aspect-[1080/1350] w-full overflow-hidden rounded-lg shadow-[0_0_5px_rgba(0,0,0,0.2)]">
          {imageSrc ? (
            <Image
              src={imageSrc}
              alt={imageAlt ?? `${title} \uD3EC\uC2A4\uD130`}
              fill
              unoptimized
              sizes="269px"
              className="object-cover"
            />
          ) : (
            <div className="h-full w-full bg-[#F1EEE9]" />
          )}
        </div>

        <div className="w-full space-y-3">
          <div className="h-px w-full bg-neutral-5" />
          <ArchiveCardName title={title} subtitle={subtitle} className="w-full" />
        </div>
      </CardContentWrapper>

      <ArrowButton direction="right" onClick={onNextClick} disabled={disableNext} offsetTop={arrowOffset} />
    </div>
  );
}
