import Image from 'next/image';
import type { ReactNode } from 'react';
import styles from './auth.module.css';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return <div className={styles.shell}>
    <header className={styles.header}>
      <Image src="/assets/logos/logo-gcs.svg" width={70} height={25} alt="GCS" priority />
    </header>
    <main className={styles.main}>{children}</main>
  </div>;
}
