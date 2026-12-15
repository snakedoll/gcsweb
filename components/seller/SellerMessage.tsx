import type { ReactNode } from 'react';
import ReloadButton from '@/components/ui/common/ReloadButton';
import styles from './state-view.module.css';

type Props = {
  children: ReactNode;
  onRetry?: () => void;
  variant?: 'products' | 'recent' | 'exposure';
};

export default function SellerMessage({ children, onRetry, variant }: Props) {
  return <div className={styles.message} data-variant={variant} role={onRetry ? 'alert' : 'status'}>
    <p>{children}</p>
    {onRetry && <ReloadButton onClick={onRetry} />}
  </div>;
}
