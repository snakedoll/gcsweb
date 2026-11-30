'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { findOptionByLabel, normalizeTagLabel, type FormOption } from '@/lib/archive/project-form';

/** 선택칸과 열린 패널을 감싸는 요소에 붙인다. 이 바깥을 누르면 패널이 닫힌다. */
export const FORM_SELECT_ATTR = 'data-form-select';

/** 패널이 열려 있을 때 바깥 누르기·Esc로 닫는다. */
export function useCloseSelectOnOutside(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!(event.target as Element | null)?.closest(`[${FORM_SELECT_ATTR}]`)) onClose();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);
}

function PlusSmallIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden>
      <path d="M10 4.5V15.5" stroke="#999694" strokeWidth="1.35" strokeLinecap="round" />
      <path d="M4.5 10H15.5" stroke="#999694" strokeWidth="1.35" strokeLinecap="round" />
    </svg>
  );
}

// 팀·연도·카테고리 패널이 같은 크기를 쓴다(13px 글자, 입력 줄 40px, 목록 줄 36px).
const PANEL_CLASS =
  'absolute left-0 right-0 top-[calc(100%+2px)] z-20 overflow-hidden rounded-lg bg-white shadow-[0px_0px_2px_0px_rgba(0,0,0,0.3)]';
const SEARCH_ROW_CLASS = 'flex h-10 items-center justify-between bg-neutral-4 px-3';
const SEARCH_INPUT_CLASS = 'w-full bg-transparent typo-body-xsmall text-neutral-10 placeholder:text-neutral-7 outline-none';
const LIST_CLASS = 'max-h-[144px] overflow-y-auto';
const ROW_CLASS = 'flex h-9 w-full shrink-0 items-center bg-neutral-2 px-3 text-left typo-body-xsmall';

/** additional/Close.svg 모양. 색은 주황. */
function CloseIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 17 17" fill="none" aria-hidden className="shrink-0 text-orange-5">
      <path
        d="M4.89631 4.89593L11.771 11.7706M4.89631 11.7706L11.771 4.89593"
        stroke="currentColor"
        strokeWidth="1.11"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function OptionRow({
  item,
  selected,
  onSelect,
}: {
  item: FormOption;
  selected: boolean;
  onSelect: (item: FormOption) => void;
}) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={selected}
      onClick={() => onSelect(item)}
      className={cn(ROW_CLASS, 'justify-between', selected ? 'text-orange-5' : 'text-neutral-10')}
    >
      <span>{item.label}</span>
      {selected ? <span aria-hidden>✓</span> : null}
    </button>
  );
}

function EmptyRow({ text }: { text: string }) {
  return <p className={cn(ROW_CLASS, 'text-neutral-7')}>{text}</p>;
}

/** 팀 선택 패널. 이름 일부로 거른다. */
export function OptionListPanel({
  items,
  selectedValue,
  searchPlaceholder,
  emptyText,
  onSelect,
}: {
  items: FormOption[];
  selectedValue?: string;
  searchPlaceholder: string;
  emptyText: string;
  onSelect: (item: FormOption) => void;
}) {
  const [query, setQuery] = useState('');
  const keyword = query.trim().toLowerCase();
  const filteredItems = keyword ? items.filter((item) => item.label.toLowerCase().includes(keyword)) : items;

  return (
    <div className={PANEL_CLASS}>
      <div className={SEARCH_ROW_CLASS}>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={searchPlaceholder}
          autoFocus
          className={SEARCH_INPUT_CLASS}
        />
        {query ? (
          <button type="button" onClick={() => setQuery('')} aria-label="검색어 지우기" className="ml-2 shrink-0">
            <CloseIcon />
          </button>
        ) : null}
      </div>
      <div role="listbox" className={LIST_CLASS}>
        {items.length === 0 ? (
          <EmptyRow text={emptyText} />
        ) : filteredItems.length === 0 ? (
          <EmptyRow text="검색 결과가 없습니다" />
        ) : (
          filteredItems.map((item) => (
            <OptionRow
              key={item.value}
              item={item}
              selected={item.value === selectedValue}
              onSelect={onSelect}
            />
          ))
        )}
      </div>
    </div>
  );
}

/** 연도·카테고리 패널. 목록에서 고르거나 새 값을 입력해 추가한다. */
export function TagInputPanel({
  placeholder,
  value,
  onChange,
  onAdd,
  items = [],
  selectedLabel,
  onSelectItem,
}: {
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  onAdd: () => void;
  items?: FormOption[];
  selectedLabel?: string;
  onSelectItem?: (item: FormOption) => void;
}) {
  const keyword = normalizeTagLabel(value).toLowerCase();
  const filteredItems = keyword ? items.filter((item) => item.label.toLowerCase().includes(keyword)) : items;
  const showAddRow = Boolean(keyword) && !findOptionByLabel(items, value);

  return (
    <div className={PANEL_CLASS}>
      <div className={SEARCH_ROW_CLASS}>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              onAdd();
            }
          }}
          placeholder={placeholder}
          autoFocus
          className={SEARCH_INPUT_CLASS}
        />
        <button type="button" onClick={onAdd} aria-label="추가" className="ml-2 inline-flex size-5 items-center justify-center">
          <PlusSmallIcon />
        </button>
      </div>
      {filteredItems.length > 0 || showAddRow ? (
        <div role="listbox" className={LIST_CLASS}>
          {showAddRow ? (
            <button type="button" onClick={onAdd} className={cn(ROW_CLASS, 'text-orange-5')}>
              {`+ "${normalizeTagLabel(value)}" 새로 추가`}
            </button>
          ) : null}
          {filteredItems.map((item) => (
            <OptionRow
              key={item.value}
              item={item}
              selected={item.label === selectedLabel}
              onSelect={(selected) => onSelectItem?.(selected)}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
