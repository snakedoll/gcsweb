import styles from './controls.module.css';

type Props = { label: string; page: number; pages: number; onChange: (page: number) => void };

export default function SellerPagination({ label, page, pages, onChange }: Props) {
  if (pages <= 1) return null;
  const count = Math.min(4, pages);
  const first = Math.max(1, Math.min(page - 1, pages - count + 1));
  return <nav aria-label={label} className={styles.pagination}>
    <button type="button" aria-label="이전 페이지" disabled={page <= 1} onClick={() => onChange(page - 1)} />
    {Array.from({ length: count }, (_, index) => first + index).map(number =>
      <button key={number} type="button" aria-label={`${number}페이지`}
        aria-current={number === page ? 'page' : undefined} onClick={() => onChange(number)}>{number}</button>)}
    <button type="button" aria-label="다음 페이지" disabled={page >= pages} onClick={() => onChange(page + 1)} />
  </nav>;
}
