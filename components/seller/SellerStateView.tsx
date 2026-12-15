import SellerHeader from './SellerHeader';
import type { ReactNode } from 'react';
import posStyles from './pos/pos.module.css';
import styles from './state-view.module.css';

/** 피그마 엠티뷰 모양: 헤더 아래 가운데 문구 한 줄. */
export default function SellerStateView({ title, message, alert = false, children }: {
  title?: string; message: string; alert?: boolean; children?: ReactNode;
}) {
  return <div className={posStyles.page}>
    {title && <SellerHeader variant="operations"><h1 className={posStyles.title}>{title}</h1></SellerHeader>}
    <main className={title ? styles.body : styles.fullBody}>
      <p role={alert ? 'alert' : 'status'}>{message}</p>
      {children}
    </main>
  </div>;
}
