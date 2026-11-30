'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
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
  selectedChips?: string[];
  onToggleFilter?: () => void;
  onReset?: () => void;
  onRemoveChip?: (value: string) => void;
  onToggleYear?: (value: string) => void;
  onToggleCategory?: (value: string) => void;
}

/** Figma mage:filter. 색은 글자색(currentColor)을 따른다. */
function FilterIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden className="shrink-0">
      <path
        d="M17.7083 10H7.4125M3.77833 10H2.29167M3.77833 10C3.77833 9.5182 3.96973 9.05612 4.31042 8.71543C4.65111 8.37474 5.11319 8.18334 5.595 8.18334C6.07681 8.18334 6.53889 8.37474 6.87958 8.71543C7.22027 9.05612 7.41167 9.5182 7.41167 10C7.41167 10.4818 7.22027 10.9439 6.87958 11.2846C6.53889 11.6253 6.07681 11.8167 5.595 11.8167C5.11319 11.8167 4.65111 11.6253 4.31042 11.2846C3.96973 10.9439 3.77833 10.4818 3.77833 10ZM17.7083 15.5058H12.9183M12.9183 15.5058C12.9183 15.9878 12.7265 16.4504 12.3857 16.7911C12.0449 17.1319 11.5828 17.3233 11.1008 17.3233C10.619 17.3233 10.1569 17.1311 9.81626 16.7904C9.47557 16.4497 9.28417 15.9877 9.28417 15.5058M12.9183 15.5058C12.9183 15.0239 12.7265 14.5622 12.3857 14.2214C12.0449 13.8806 11.5828 13.6892 11.1008 13.6892C10.619 13.6892 10.1569 13.8806 9.81626 14.2213C9.47557 14.562 9.28417 15.024 9.28417 15.5058M9.28417 15.5058H2.29167M17.7083 4.49418H15.1208M11.4867 4.49418H2.29167M11.4867 4.49418C11.4867 4.01237 11.6781 3.55029 12.0188 3.2096C12.3594 2.86891 12.8215 2.67751 13.3033 2.67751C13.5419 2.67751 13.7781 2.7245 13.9985 2.8158C14.2189 2.90709 14.4192 3.04091 14.5879 3.2096C14.7566 3.37829 14.8904 3.57856 14.9817 3.79897C15.073 4.01938 15.12 4.25561 15.12 4.49418C15.12 4.73275 15.073 4.96898 14.9817 5.18939C14.8904 5.40979 14.7566 5.61006 14.5879 5.77875C14.4192 5.94745 14.2189 6.08126 13.9985 6.17256C13.7781 6.26385 13.5419 6.31084 13.3033 6.31084C12.8215 6.31084 12.3594 6.11945 12.0188 5.77875C11.6781 5.43806 11.4867 4.97599 11.4867 4.49418Z"
        stroke="currentColor"
        strokeMiterlimit="10"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Figma Additional/Down-filled */
function ChevronIcon({ className }: { className?: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden className={cn('shrink-0', className)}>
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M10.2171 13.1237C10.096 13.2406 9.90401 13.2406 9.78292 13.1237L4.63222 8.14965C4.37777 7.90393 4.37777 7.4962 4.63222 7.25048L4.8026 7.08594C5.0448 6.85205 5.42874 6.85205 5.67093 7.08594L9.78288 11.0569C9.90399 11.1738 10.096 11.1738 10.2171 11.0568L14.3279 7.08578C14.5699 6.85195 14.9537 6.85178 15.1959 7.0854L15.3671 7.25049C15.6219 7.49615 15.622 7.90413 15.3675 8.14997L10.2171 13.1237Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** Figma ri:reset-right-fill (시안처럼 90도 돌려 쓴다) */
function ResetIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden className="shrink-0 rotate-90">
      <path
        d="M2 12C2 17.523 6.477 22 12 22C17.523 22 22 17.523 22 12C22 6.477 17.523 2 12 2V4C13.8812 4.00015 15.7023 4.66326 17.1431 5.87283C18.5839 7.0824 19.5524 8.76104 19.8784 10.6138C20.2043 12.4666 19.8669 14.375 18.9254 16.0037C17.9839 17.6324 16.4986 18.8772 14.7304 19.5194C12.9622 20.1616 11.0242 20.1601 9.25692 19.5152C7.48967 18.8703 6.00622 17.6233 5.06721 15.9931C4.12821 14.363 3.79371 12.4541 4.1225 10.6018C4.45129 8.74954 5.42232 7.07237 6.865 5.865L9 8V2H3L5.446 4.447C4.36318 5.38488 3.49497 6.54489 2.90035 7.84817C2.30574 9.15146 1.99866 10.5675 2 12Z"
        fill="var(--color-neutral-10)"
      />
    </svg>
  );
}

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
  selectedChips,
  onToggleFilter,
  onReset,
  onRemoveChip,
  onToggleYear,
  onToggleCategory,
}: FilterAreaProps) {
  const selectedYearSet = new Set(selectedYears);
  const selectedCategorySet = new Set(selectedCategories);
  const chips = selectedChips ?? [...selectedYears, ...selectedCategories];

  return (
    <div className={cn('flex w-[325px] flex-col items-start', className)}>
      <div className="flex items-start gap-3">
        <FilterToggleButton active={isFilterOpen} hasSelection={chips.length > 0} onClick={onToggleFilter} />
        <FieldSelect placeholder="정렬" value={sortValue} options={sortOptions} onChange={onSortChange} />
        <FieldSelect
          placeholder="공개 설정"
          value={visibilityValue}
          options={visibilityOptions}
          onChange={onVisibilityChange}
        />
      </div>

      {isFilterOpen ? (
        <div className="mt-5 w-full rounded-lg bg-neutral-2 p-4">
          <div className={cn('flex flex-col', chips.length > 0 ? 'gap-6' : 'gap-3')}>
            <div className="flex flex-col gap-3">
              <OptionRow label="연도" options={years} selected={selectedYearSet} onToggle={onToggleYear} />
              <OptionRow label="카테고리" options={categories} selected={selectedCategorySet} onToggle={onToggleCategory} />
            </div>

            {chips.length > 0 ? (
              <div className="flex items-center gap-3">
                <button type="button" onClick={onReset} className="inline-flex items-center justify-center">
                  <ResetIcon />
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  {chips.map((chip) => (
                    <Filter
                      key={`chip-${chip}`}
                      variant="delete"
                      contents={chip}
                      onClick={onRemoveChip ? () => onRemoveChip(chip) : undefined}
                    />
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
