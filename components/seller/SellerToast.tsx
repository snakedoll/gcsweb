import Image from 'next/image';
import { useEffect, type ReactNode } from 'react';
import styles from './toast.module.css';

export function useToastTimeout<T>(notice: T | null, clear: (value: null) => void, duration = 4000) {
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => clear(null), duration);
    return () => window.clearTimeout(timer);
  }, [notice, clear, duration]);
}

export default function SellerToast({ children, alert = false, variant = 'operations' }: {
  children: ReactNode; alert?: boolean; variant?: 'operations' | 'home' | 'invite';
}) {
  return <div className={styles.toast} role={alert ? 'alert' : 'status'} aria-atomic="true" data-variant={variant}>
    <span><Image src={variant === 'home' ? '/assets/seller/info.svg' : '/assets/seller/orders/refund-info.svg'} alt="" width={21.5} height={21.5} /></span>
    <p>{children}</p>
  </div>;
}
