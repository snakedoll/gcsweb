'use client';

import Image from 'next/image';
import { useState } from 'react';
import { validDiscount, type Discount } from './product-discounts';
import styles from './discount.module.css';

export default function PosDiscountForm({ limit, count, onApply, onCancel }: {
  limit: number;
  count: number;
  onApply: (rule: Discount) => void;
  onCancel: () => void;
}) {
  const [input, setInput] = useState('');
  const [unit, setUnit] = useState<Discount['unit']>('원');
  const [preset, setPreset] = useState<number | null>(null);
  const value = preset ?? (/^\d+$/.test(input) ? Number(input) : NaN);
  const valid = validDiscount({ unit, value }, limit);
  const error = (preset !== null || input !== '') && !valid;
  const presets = unit === '원' ? [1000, 2000, 3000, 4000, 5000] : [5, 10, 15, 20, 25];

  return <form className={styles.form} aria-label="할인 적용" onSubmit={event => {
    event.preventDefault();
    if (valid) onApply({ unit, value });
  }}>
    <div className={styles.heading}>
      <h2>할인 금액 설정</h2>
      <span>선택한 상품 {count}개</span>
      <button type="button" aria-label="할인 설정 닫기" onClick={onCancel}>×</button>
    </div>
    <div className={styles.presets}>
      {presets.map(amount => <button key={amount} type="button" aria-pressed={preset === amount}
        onClick={() => { setInput(''); setPreset(amount); }}>{amount.toLocaleString('ko-KR')}{unit}</button>)}
    </div>
    <div className={styles.controls}>
      <div className={styles.field} data-error={error}>
        <input type="text" inputMode="numeric" aria-label={unit === '원' ? '할인 금액' : '할인율'}
          placeholder={unit === '원' ? '할인 금액을 입력해주세요 (최소 100원)' : '할인율을 입력해주세요 (1~100%)'}
          aria-invalid={error} aria-describedby={error ? 'pos-discount-error' : undefined}
          value={/^\d+$/.test(input) ? Number(input).toLocaleString('ko-KR') : input}
          onChange={event => {
            setPreset(null);
            setInput(event.target.value.replaceAll(',', ''));
          }} />
        {error && <>
          <Image src="/assets/seller/pos/discount-danger.svg" alt="" width={18} height={17} />
          <span className="sr-only" role="alert" id="pos-discount-error">
            {unit === '원' ? '100원 이상, 선택 상품의 단가 이하로 입력해주세요.' : '1에서 100 사이의 정수를 입력해주세요.'}
          </span>
        </>}
      </div>
      {(['원', '%'] as const).map(item => <button type="button" key={item} aria-pressed={unit === item}
        onClick={() => { if (item !== unit) { setUnit(item); setInput(''); setPreset(null); } }}>{item}</button>)}
      <button type="submit" disabled={!valid}>완료</button>
    </div>
  </form>;
}
