'use client';

import ReloadButton from '@/components/ui/common/ReloadButton';
import { dottedDate, sellerDate, sellerTime } from '../date';
import Image from 'next/image';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import Button from '@/components/ui/button/Button';
import type { PosStaffMember, PosStaffService, PosStaffSnapshot } from '@/lib/services/pos-staff-service';
import { usePosStaffService } from './PosProvider';
import styles from './staff.module.css';

const assets = '/assets/seller/pos/staff';
type Action = 'approve' | 'reject' | 'remove';

export function staffDate(member: PosStaffMember, registered: boolean, now = new Date()) {
  const value = registered ? member.registeredAt : member.requestedAt;
  if (!value || Number.isNaN(Date.parse(value))) return registered ? '등록일 정보 없음' : '요청일 정보 없음';
  if (registered) return `등록일 ${dottedDate(sellerDate(value))}`;
  const requested = sellerDate(value) === sellerDate(now.toISOString())
    ? sellerTime(value)
    : dottedDate(sellerDate(value));
  return `${requested} 등록 요청`;
}

export default function PosStaffPanel({ disabled = false, onOpen, service: providedService }: { disabled?: boolean; onOpen?: () => void; service?: PosStaffService }) {
  const service = usePosStaffService(providedService);
  const id = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<PosStaffSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [working, setWorking] = useState(false);
  const [failure, setFailure] = useState<{ action: Action; id: string } | null>(null);
  const [copyMessage, setCopyMessage] = useState('');
  const [copying, setCopying] = useState(false);
  const locked = useRef(false);
  const copyLocked = useRef(false);
  const mounted = useRef(false);

  const load = useCallback(async () => {
    if (locked.current) return;
    locked.current = true;
    setLoading(true); setLoadError(false);
    try { const result = await service.getStaff(); if (mounted.current) setData(result); }
    catch { if (mounted.current) setLoadError(true); }
    finally { locked.current = false; if (mounted.current) setLoading(false); }
  }, [service]);

  useEffect(() => {
    mounted.current = true;
    const unsubscribe = service.subscribeToInviteChanges?.(() => void load());
    void load();
    return () => {
      mounted.current = false;
      unsubscribe?.();
    };
  }, [load, service]);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.focus();
    void load();
    const timer = window.setInterval(() => { if (!document.hidden) void load(); }, 10000);
    return () => window.clearInterval(timer);
  }, [load, open]);

  async function act(action: Action, id: string) {
    if (locked.current) return;
    locked.current = true; setWorking(true); setFailure(null);
    try { const result = await service[action](id); if (mounted.current) setData(result); }
    catch { if (mounted.current) setFailure({ action, id }); }
    finally { locked.current = false; if (mounted.current) setWorking(false); }
  }

  async function copyInvite() {
    if (!data || copyLocked.current) return;
    copyLocked.current = true; setCopying(true); setCopyMessage('');
    try {
      await navigator.clipboard.writeText(data.inviteUrl);
      if (mounted.current) setCopyMessage('직원 초대 링크를 복사했어요.');
    } catch {
      if (mounted.current) setCopyMessage('복사하지 못했어요. 링크를 직접 선택해 복사해주세요.');
    } finally { copyLocked.current = false; if (mounted.current) setCopying(false); }
  }

  function closePanel() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  const busy = loading || working;
  function rows(members: PosStaffMember[], registered: boolean) {
    return <ul className={registered ? styles.registered : styles.pending} aria-label={registered ? '등록된 직원 목록' : '승인 대기 목록'}>
      {members.map(member => <li key={member.id} className={styles.row}>
        <span className={styles.avatar} aria-hidden="true">{Array.from(member.name)[0]}</span>
        <div className={styles.info}><strong>{member.name}</strong><span>{staffDate(member, registered)}</span></div>
        <div className={styles.actions}>
          {registered ? <Button type="button" color="white" size="s" className={styles.remove} disabled={busy} aria-label={`${member.name} 삭제`} onClick={() => void act('remove', member.id)}>삭제</Button>
            : <><Button type="button" color="white" size="s" disabled={busy} aria-label={`${member.name} 거절`} onClick={() => void act('reject', member.id)}>거절</Button>
              <Button type="button" color="orange" size="s" disabled={busy} aria-label={`${member.name} 승인`} onClick={() => void act('approve', member.id)}>승인</Button></>}
        </div>
      </li>)}
    </ul>;
  }

  return <>
    <Button ref={triggerRef} type="button" size="s" color="white" className={styles.trigger} disabled={disabled} aria-label="직원 관리" aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? id : undefined}
      onClick={() => {
        if (open) {
          closePanel();
          return;
        }
        setOpen(true);
        setCopyMessage('');
        onOpen?.();
      }}>
      직원 관리{data && data.pending.length > 0 && <span className={styles.badge} aria-label={`승인 대기 ${data.pending.length}명`}>{data.pending.length}</span>}
    </Button>
    {open && <div
      ref={panelRef}
      id={id}
      role="dialog"
      aria-labelledby={`${id}-title`}
      tabIndex={-1}
      className={styles.drawer}
      onKeyDown={event => {
        if (event.key !== 'Escape' || event.defaultPrevented) return;
        event.preventDefault();
        event.stopPropagation();
        closePanel();
      }}
    >
      <div className={styles.header}><h2 id={`${id}-title`}>직원 관리</h2><button type="button" aria-label="직원 관리 닫기" onClick={closePanel}><Image src={`${assets}/close.svg`} alt="" width={20} height={20} /></button></div>
      <div className={styles.content} aria-busy={busy}>
        <section className={styles.invite}>
          <label htmlFor={`${id}-invite`}>직원 초대 링크</label>
          <div className={styles.link}><input id={`${id}-invite`} readOnly value={data?.inviteUrl ?? ''} placeholder="링크를 불러오는 중입니다." onFocus={event => event.currentTarget.select()} />
            <button type="button" aria-label="직원 초대 링크 복사" disabled={!data || copying} onClick={() => void copyInvite()}><Image src={`${assets}/copy.svg`} alt="" width={12.9167} height={16.25} /></button>
          </div>
          {copyMessage && <p role="status" className={styles.note}>{copyMessage}</p>}
        </section>
        {loading && <p role="status">직원 정보를 불러오는 중입니다.</p>}
        {loadError && <div role="alert"><p>직원 정보를 불러오지 못했어요.</p><ReloadButton disabled={busy} onClick={() => void load()} /></div>}
        {failure && <div role="alert"><p>직원 변경에 실패했어요. 기존 목록을 유지했습니다.</p><Button type="button" color="white" size="s" disabled={busy} onClick={() => void act(failure.action, failure.id)}>다시 시도</Button></div>}
        {working && <p role="status">직원 변경을 처리하는 중입니다.</p>}
        {data && <>
          <section className={styles.section}><h3>승인 대기{data.pending.length > 0 && ` (${data.pending.length})`}</h3>{data.pending.length ? rows(data.pending, false) : <p className={styles.empty}>승인 대기중인 직원이 없습니다.</p>}</section>
          <section className={styles.section}><h3>등록된 직원{data.registered.length > 0 && ` (${data.registered.length})`}</h3>{data.registered.length ? rows(data.registered, true) : <p className={styles.empty}>등록된 직원이 없습니다.</p>}</section>
        </>}
      </div>
    </div>}
  </>;
}
