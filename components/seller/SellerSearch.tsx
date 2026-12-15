import styles from './controls.module.css';

type Props = {
  variant: 'orders' | 'products' | 'exposure';
  value: string;
  maxLength?: number;
  onChange: (value: string) => void;
};

export default function SellerSearch({ variant, value, maxLength, onChange }: Props) {
  return <label className={styles.search} data-variant={variant}>
    <span className="sr-only">{variant === 'orders' ? '상품·주문번호 검색' : '상품 검색'}</span>
    <input type="search" placeholder="상품 검색" value={value} maxLength={maxLength}
      onChange={event => onChange(event.currentTarget.value)} />
    <span aria-hidden="true" />
  </label>;
}
