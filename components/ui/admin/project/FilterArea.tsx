'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import MaskIcon from '@/components/ui/common/MaskIcon';
import { cn } from '@/lib/utils';
import Filter from './Filter';

interface FilterAreaProps {
  className?: string;
  isFilterOpen?: boolean;
  sortValue?: string;
  sortOptions?: string[];
  onSortChange?: (value: string) => void;
  visibilityValue?: string;
  visibilityOptions?: string[];
  onVisibilityChange?: (value: string) => void;
  years?: string[];
  selectedYears?: string[];
  categories?: string[];
  selectedCategories?: string[];
  onToggleFilter?: () => void;
  /** 연도·카테고리·정렬·공개 설정을 모두 처음 상태로 */
  onReset?: () => void;
  onToggleYear?: (value: string) => void;
  onToggleCategory?: (value: string) => void;
}

const FilterIcon = () => <MaskIcon src="/assets/icons/additional/mage_filter.svg" size={20} />;

const ChevronIcon = ({ className }: { className?: string }) => (
  <MaskIcon src="/assets/icons/additional/Additional/Down-filled.svg" size={20} className={className} />
);

/** 시안처럼 90도 돌려 쓴다. 옆 버튼 아이콘과 같은 크기·회색. */
const ResetIcon = () => (
  <MaskIcon src="/assets/icons/additional/reset-right-fill.svg" size={20} className="rotate-90 text-neutral-7" />
);

// 필터·정렬·공개 설정 버튼 공통. 값을 쓰는 중이면 옅은 주황, 펼치기만 했으면 주황 테두리, 아니면 회색.
const CONTROL_BASE_CLASS = 'inline-flex shrink-0 items-center gap-1 rounded-lg border px-3 py-2 typo-body-xsmall';
const CONTROL_ACTIVE_CLASS = 'border-orange-5 bg-orange-1 text-orange-5';
const CONTROL_IDLE_CLASS = 'border-neutral-5 bg-neutral-2 text-neutral-7';
const CONTROL_OPEN_CLASS = 'border-orange-5 bg-neutral-2 text-neutral-7';

function FieldSelect({
  placeholder,
  value,
  options = [],
  onChange,
  className,
}: {
  placeholder: string;
  value?: string;
  options?: string[];
  onChange?: (value: string) => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const isSelected = Boolean(value);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={cn('relative shrink-0', className)}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          CONTROL_BASE_CLASS,
          isSelected ? CONTROL_ACTIVE_CLASS : open ? CONTROL_OPEN_CLASS : CONTROL_IDLE_CLASS
        )}
      >
        <span className="whitespace-nowrap">{value ?? placeholder}</span>
        <ChevronIcon className={isSelected ? undefined : 'text-neutral-6'} />
      </button>

      {open ? (
        <ul
          role="listbox"
          className="absolute left-0 top-[calc(100%+5px)] z-20 w-max min-w-full overflow-hidden rounded-lg bg-white py-1 shadow-[0px_0px_3px_0px_rgba(0,0,0,0.15)]"
        >
          {options.map((option) => {
            // 값이 없으면 첫 선택지(예: 전체)가 고른 상태다.
            const selected = option === (value ?? options[0]);
            return (
              <li key={option} role="option" aria-selected={selected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange?.(option);
                    setOpen(false);
                  }}
                  className={cn(
                    'flex h-9 w-full items-center justify-between px-3 typo-body-xsmall',
                    selected ? 'text-orange-5' : 'text-neutral-10'
                  )}
                >
                  <span>{option}</span>
                  {selected ? <span aria-hidden>✓</span> : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

function FilterToggleButton({
  active,
  hasSelection,
  onClick,
}: {
  active: boolean;
  /** 고른 연도·카테고리가 있으면 옅은 주황, 없이 펼치기만 했으면 주황 테두리만. */
  hasSelection: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        CONTROL_BASE_CLASS,
        hasSelection ? CONTROL_ACTIVE_CLASS : active ? CONTROL_OPEN_CLASS : CONTROL_IDLE_CLASS
      )}
    >
      <span>필터</span>
      <FilterIcon />
    </button>
  );
}

/** 칩 사이 간격(gap-1) */
const OPTION_GAP_PX = 4;
const MORE_LABEL = '...';

/**
 * 접혀 있을 때 한 줄(`...` 칩 포함)에 들어가는 항목만 고른다. 고른 항목은 항상 넣는다.
 * 모두 한 줄에 들어가면 null(접을 필요 없음).
 */
function pickOneLineOptions(
  options: string[],
  selected: Set<string>,
  widths: Map<string, number>,
  rowWidth: number
): string[] | null {
  const widthOf = (option: string) => widths.get(option) ?? 0;
  const allWidth = options.reduce((sum, option) => sum + widthOf(option), 0) + OPTION_GAP_PX * (options.length - 1);
  if (allWidth <= rowWidth) return null;

  const budget = rowWidth - widthOf(MORE_LABEL) - OPTION_GAP_PX;
  const chosen = new Set(options.filter((option) => selected.has(option)));
  let used = [...chosen].reduce((sum, option) => sum + widthOf(option) + OPTION_GAP_PX, 0);
  for (const option of options) {
    if (chosen.has(option)) continue;
    if (used + widthOf(option) > budget) break;
    chosen.add(option);
    used += widthOf(option) + OPTION_GAP_PX;
  }
  return options.filter((option) => chosen.has(option));
}

function OptionRow({
  label,
  options,
  selected,
  onToggle,
}: {
  label: string;
  options: string[];
  selected: Set<string>;
  onToggle?: (value: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const rowRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [rowWidth, setRowWidth] = useState(0);
  const [widths, setWidths] = useState<Map<string, number>>(new Map());

  // 줄 너비가 바뀌면(화면 크기 등) 다시 계산한다.
  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    setRowWidth(row.getBoundingClientRect().width);
    const observer = new ResizeObserver(([entry]) => setRowWidth(entry.contentRect.width));
    observer.observe(row);
    return () => observer.disconnect();
  }, []);

  // 보이지 않는 곳에 칩을 모두 그려 너비를 잰다.
  useLayoutEffect(() => {
    const measure = measureRef.current;
    if (!measure) return;
    const items = [...options, MORE_LABEL];
    setWidths(new Map(items.map((item, index) => [item, (measure.children[index] as HTMLElement).offsetWidth])));
  }, [options]);

  const oneLine = rowWidth > 0 && widths.size > 0 ? pickOneLineOptions(options, selected, widths, rowWidth) : null;
  const collapsible = oneLine !== null;
  const visibleOptions = expanded || oneLine === null ? options : oneLine;

  return (
    <div className="flex items-start gap-2">
      <span className="w-12 shrink-0 py-1 typo-body-xsmall text-black">{label}</span>
      <div ref={rowRef} className="relative flex min-w-0 flex-1 flex-wrap items-center gap-1">
        <div ref={measureRef} aria-hidden className="pointer-events-none invisible absolute left-0 top-0 flex gap-1 whitespace-nowrap">
          {[...options, MORE_LABEL].map((item) => (
            <Filter key={`measure-${label}-${item}`} variant="option" contents={item} />
          ))}
        </div>
        {visibleOptions.map((option) => (
          <Filter
            key={`${label}-${option}`}
            variant="option"
            status={selected.has(option) ? 'selected' : 'unselected'}
            contents={option}
            onClick={onToggle ? () => onToggle(option) : undefined}
          />
        ))}
        {collapsible ? (
          <Filter
            variant="option"
            contents={expanded ? '접기' : MORE_LABEL}
            onClick={() => setExpanded((prev) => !prev)}
          />
        ) : null}
      </div>
    </div>
  );
}

export default function FilterArea({
  className,
  isFilterOpen = true,
  sortValue,
  sortOptions,
  onSortChange,
  visibilityValue,
  visibilityOptions,
  onVisibilityChange,
  years = [],
  selectedYears = [],
  categories = [],
  selectedCategories = [],
  onToggleFilter,
  onReset,
  onToggleYear,
  onToggleCategory,
}: FilterAreaProps) {
  const selectedYearSet = new Set(selectedYears);
  const selectedCategorySet = new Set(selectedCategories);
  const hasSelection = selectedYears.length > 0 || selectedCategories.length > 0;
  // 필터·정렬·공개 설정 중 하나라도 쓰는 중이면 전체 초기화 버튼을 보인다.
  const inUse = hasSelection || Boolean(sortValue) || Boolean(visibilityValue);

  return (
    <div className={cn('flex w-[325px] flex-col items-start', className)}>
      <div className="flex w-full items-center gap-1">
        <div className="flex items-center gap-3">
          <FilterToggleButton active={isFilterOpen} hasSelection={hasSelection} onClick={onToggleFilter} />
          <FieldSelect placeholder="정렬" value={sortValue} options={sortOptions} onChange={onSortChange} />
          <FieldSelect
            placeholder="공개 설정"
            value={visibilityValue}
            options={visibilityOptions}
            onChange={onVisibilityChange}
          />
        </div>
        {inUse ? (
          <button
            type="button"
            onClick={onReset}
            aria-label="필터·정렬·공개 설정 초기화"
            // 버튼 글자 길이와 상관없이, 위 검색바의 돋보기 아이콘과 세로 가운데선을 맞춘다
            // (돋보기: 오른쪽 여백 12px + 24px 아이콘 → 초기화 20px 아이콘은 오른쪽 14px 띄움).
            className="ml-auto mr-[14px] inline-flex shrink-0 items-center justify-center"
          >
            <ResetIcon />
          </button>
        ) : null}
      </div>

      {isFilterOpen ? (
        <div className="mt-5 w-full rounded-lg bg-neutral-2 p-4">
          <div className="flex flex-col gap-3">
            <OptionRow label="연도" options={years} selected={selectedYearSet} onToggle={onToggleYear} />
            <OptionRow label="카테고리" options={categories} selected={selectedCategorySet} onToggle={onToggleCategory} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
