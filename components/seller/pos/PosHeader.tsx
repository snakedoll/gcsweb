'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import ToggleSwitch from '@/components/ui/button/ToggleSwitch';
import { sellerRoutes } from '@/lib/routes';
import { withOperationalStore } from '@/lib/services/seller-api-client';
import { usePosSession } from './PosProvider';
import PosStaffPanel from './PosStaffPanel';
import styles from './pos.module.css';

const assets = '/assets/seller/pos';
export const operationalTitles = { pos: '현장 포스', orders: '전체 주문 조회', board: '주문서 보드' };
const titles = operationalTitles;
type PosHeaderPage = keyof typeof operationalTitles;
// 공용 토스트(TimedToast)와 같은 시간(2.5초)·곡선: 내려오며 나타났다가 올라가며 사라진다.
const helpDisplayMs = 2500;
const helpLeaveMs = 350;
/** 퇴장이 끝나면 transitionend로 지운다. 이벤트가 오지 않을 때(백그라운드 탭 등)만 이 시간에 지운다. */
const helpRemoveFallbackMs = helpDisplayMs + 150;
const shownHelpAccounts = new Set<string>();
const helpMessages = {
  intro: '토글을 누르면 QR샵을 오픈할 수 있어요. 오픈시 고객들에게 상품이 노출돼요',
  opened: '현재 QR샵이 열려있는 상태에요. 행사가 끝났을 경우 샵을 닫아주세요!',
  closed: '현재 QR샵이 닫혀있는 상태에요. 행사가 시작했을 경우 샵을 열어주세요!',
};

export default function PosHeader({ pending = false, initialHelp = true, page = 'pos', accountId }: { pending?: boolean; initialHelp?: boolean; page?: PosHeaderPage; accountId?: string }) {
  const session = usePosSession();
  const getStoreOpen = session?.service.getStoreOpen;
  const setStoreOpen = session?.service.setStoreOpen;
  const storeSlug = session?.storeSlug;
  const [qrOpen, setQrOpen] = useState(false);
  const [qrLoaded, setQrLoaded] = useState(!getStoreOpen);
  const [qrPending, setQrPending] = useState(false);
  const [qrError, setQrError] = useState('');
  const [qrRetry, setQrRetry] = useState(0);
  const savingQr = useRef(false);
  const [openHelp, setOpenHelp] = useState<{ id: number; accountId?: string; message: string } | null>(null);
  const showHelp = openHelp !== null && openHelp.accountId === accountId;
  const helpId = useRef(0);
  // 같은 문구도 다시 부르면 처음부터 다시 뜬다(key가 바뀜).
  const showHelpMessage = useCallback((message: string) => {
    helpId.current += 1;
    setOpenHelp({ id: helpId.current, accountId, message });
  }, [accountId]);
  const [menuOpen, setMenuOpen] = useState(false);
  const navigation = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!initialHelp || !accountId || shownHelpAccounts.has(accountId)) return;
    const key = `gcsweb:pos:qr-help:${accountId}`;
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, '1');
    } catch { /* The in-memory flag still covers client navigation. */ }
    shownHelpAccounts.add(accountId);
    showHelpMessage(helpMessages.intro);
  }, [accountId, initialHelp, showHelpMessage]);

  useEffect(() => {
    if (!menuOpen) return;
    function dismissOutside(event: PointerEvent) {
      if (event.target instanceof Node && !navigation.current?.contains(event.target)) setMenuOpen(false);
    }
    function dismissOnEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape' || !navigation.current?.contains(document.activeElement)) return;
      setMenuOpen(false);
      trigger.current?.focus();
    }
    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('keydown', dismissOnEscape);
    return () => {
      document.removeEventListener('pointerdown', dismissOutside);
      document.removeEventListener('keydown', dismissOnEscape);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!getStoreOpen) return;
    let active = true;
    setQrError('');
    getStoreOpen().then(isOpen => {
      if (!active) return;
      setQrOpen(isOpen);
      setQrLoaded(true);
    }).catch(() => {
      if (active) setQrError('QR샵 영업 상태를 불러오지 못했어요.');
    });
    return () => { active = false; };
  }, [getStoreOpen, qrRetry]);

  async function changeQrOpen(isOpen: boolean) {
    if (savingQr.current) return;
    setOpenHelp(null);
    if (!setStoreOpen) {
      setQrOpen(isOpen);
      showHelpMessage(isOpen ? helpMessages.opened : helpMessages.closed);
      return;
    }
    savingQr.current = true;
    setQrPending(true);
    setQrError('');
    try {
      const saved = await setStoreOpen(isOpen);
      setQrOpen(saved);
      showHelpMessage(saved ? helpMessages.opened : helpMessages.closed);
    }
    catch { setQrError('QR샵 영업 상태를 변경하지 못했어요.'); }
    finally { savingQr.current = false; setQrPending(false); }
  }

  // 토글 문구(#119): 켜짐 = 영업중, 꺼짐 = 영업종료.
  const qrStatusLabel = qrOpen ? '영업중' : '영업종료';

  return (
    <header className={styles.header}>
      <div ref={navigation} className={styles.navigation}>
        <h1><button ref={trigger} type="button" className={styles.title} aria-expanded={menuOpen} aria-controls="pos-navigation" onClick={() => setMenuOpen(open => !open)}>
          <span>{titles[page]}</span><Image src={`${assets}/down.svg`} alt="" width={24} height={24} />
        </button></h1>
        <nav id="pos-navigation" aria-label="현장 운영 화면" className={styles.menu} hidden={!menuOpen}>
          {page !== 'pos' && <Link href={withOperationalStore(sellerRoutes.pos, storeSlug)} onClick={() => setMenuOpen(false)}>{titles.pos}</Link>}
          <Link href={withOperationalStore(sellerRoutes.orders, storeSlug)} aria-current={page === 'orders' ? 'page' : undefined} onClick={() => setMenuOpen(false)}>{titles.orders}</Link>
        </nav>
      </div>
      <div className={styles.headerActions}>
        {session?.role !== 'STAFF' && <PosStaffPanel disabled={pending} onOpen={() => setOpenHelp(null)} />}
        <button type="button" className={styles.qrLabel} aria-label={`${qrStatusLabel} 도움말`} aria-expanded={showHelp} onClick={() => showHelp ? setOpenHelp(null) : showHelpMessage(helpMessages.intro)}>{qrStatusLabel}</button>
        <label className={styles.qrControl}>
          <span className="sr-only">QR샵 영업</span>
          <ToggleSwitch checked={qrOpen} disabled={pending || qrPending || !qrLoaded} onChange={checked => void changeQrOpen(checked)} />
        </label>
      </div>
      {qrError && <p role="alert">{qrError} {!qrLoaded && <button type="button" onClick={() => setQrRetry(attempt => attempt + 1)}>다시 불러오기</button>}</p>}
      {showHelp && <QrHelp key={openHelp.id} message={openHelp.message} onDone={() => setOpenHelp(null)} />}
    </header>
  );
}

function QrHelp({ message, onDone }: { message: string; onDone: () => void }) {
  const [phase, setPhase] = useState<'enter' | 'shown' | 'leave'>('enter');
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const done = useRef(false);

  const finish = useCallback(() => {
    if (done.current) return;
    done.current = true;
    onDoneRef.current();
  }, []);

  useEffect(() => {
    // 첫 프레임에 'enter' 모양이 그려진 뒤 바꿔야 내려오는 움직임이 보인다.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setPhase('shown'));
    });
    const leaveTimer = window.setTimeout(() => setPhase('leave'), helpDisplayMs - helpLeaveMs);
    const doneTimer = window.setTimeout(finish, helpRemoveFallbackMs);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(leaveTimer);
      window.clearTimeout(doneTimer);
    };
  }, [finish]);

  return (
    <div className={styles.help} role="note">
      <div
        className={styles.helpMotion}
        data-phase={phase}
        // 동작 줄이기 설정에서도 opacity는 바뀌므로 opacity 끝을 기준으로 지운다.
        onTransitionEnd={(e) => {
          if (phase === 'leave' && e.target === e.currentTarget && e.propertyName === 'opacity') finish();
        }}
      >
        <Image src={`${assets}/tooltip.svg`} alt="" width={474} height={57.9998} />
        <p>{message}</p>
      </div>
    </div>
  );
}
