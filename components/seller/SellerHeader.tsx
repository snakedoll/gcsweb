import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { sellerRoutes } from '@/lib/routes';
import styles from './header.module.css';

type HeaderProps =
  | { variant: 'home' }
  | { variant: 'back'; title: string; titleId?: string; replace?: boolean }
  | { variant: 'operations'; children: ReactNode };

export default function SellerHeader(props: HeaderProps) {
  return <header className={styles.header} data-variant={props.variant}>
    {props.variant === 'home' ? <Image src="/assets/seller/header.svg" alt="GCS" width={1392} height={25} priority />
      : props.variant === 'back' ? <>
        <Link href={sellerRoutes.home} replace={props.replace} aria-label="판매 관리 홈으로">
          <Image src="/assets/icons/additional/Additional/Left-filled.svg" alt="" width={28} height={28} />
        </Link>
        <h1 id={props.titleId} tabIndex={-1}>{props.title}</h1>
      </> : props.children}
  </header>;
}
