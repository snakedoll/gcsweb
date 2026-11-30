import { cn } from '@/lib/utils';

interface MaskIconProps {
  /** public 아래 아이콘 경로 (예: /assets/icons/additional/Close.svg) */
  src: string;
  /** 가로·세로 px */
  size?: number;
  /** 색은 text-* 클래스로 준다(아이콘 모양만 쓰고 색은 글자색을 따른다). */
  className?: string;
}

/** assets/icons의 SVG 파일을 글자색으로 칠해 보여 준다. */
export default function MaskIcon({ src, size = 24, className }: MaskIconProps) {
  const mask = `url("${src}") center / ${size}px ${size}px no-repeat`;
  return (
    <span
      aria-hidden
      className={cn('inline-block shrink-0 bg-current', className)}
      style={{ width: size, height: size, mask, WebkitMask: mask }}
    />
  );
}
