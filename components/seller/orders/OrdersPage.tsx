'use client';

import { dateTitle, sellerTime } from '../date';
import SellerToast from '../SellerToast';
import SellerPagination from '../SellerPagination';
import SellerMessage from '../SellerMessage';
import SellerSearch from '../SellerSearch';
import Image from 'next/image';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ORDERS_PAGE_SIZE, orderItemsText, orderPaymentLabels, seoulOrderDate, type OrdersQuery, type OrdersResult, type OrdersService, type SalesOrder } from '@/lib/services/orders-service';
import { StoreApiError } from '@/lib/services/seller-api-client';
import { formatWon } from '@/lib/utils';
import { usePosSession } from '../pos/PosProvider';
import PosHeader from '../pos/PosHeader';
import RefundDialog from './RefundDialog';
import { replaceSellerQuery, sellerPageParam, useSellerQuery } from '../hooks/useSellerQuery';
import styles from './orders.module.css';

const searchLimit = 50;

function isOrderDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '0100-01-01') return false;
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

const assets = '/assets/seller/orders';
const filters = [{ label: '전체', refundedOnly: false }, { label: '환불완료', refundedOnly: true }] as const;
const manualRefundHelp = {
  card: '카드 결제는 카드 단말기에서 별도 취소해주세요.',
  cash: '현금 결제는 고객에게 현금으로 별도 환불해주세요.',
  transfer: '계좌이체 결제는 고객 계좌로 별도 송금해주세요.',
  onsite: '고객이 사용한 현장 결제수단으로 별도 환불해주세요.',
};

function CalendarIcon() {
  return <span className={styles.calendarIcon} aria-hidden="true">
    <span className={styles.calendarBox} />
    <Image className={styles.calendarLine} src={`${assets}/calendar-line.svg`} alt="" width={12} height={1.04167} />
    <Image className={styles.calendarPinLeft} src={`${assets}/calendar-pin.svg`} alt="" width={3.04167} height={1.04167} />
    <Image className={styles.calendarPinRight} src={`${assets}/calendar-pin.svg`} alt="" width={3.04167} height={1.04167} />
    <Image className={styles.calendarDots1} src={`${assets}/calendar-dots-1.svg`} alt="" width={8.375} height={1.04167} />
    <Image className={styles.calendarDots2} src={`${assets}/calendar-dots-2.svg`} alt="" width={8.375} height={1.04167} />
  </span>;
}

function OrderItemsCell({ order }: { order: SalesOrder }) {
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);
  const text = useRef<HTMLParagraphElement>(null);
  const id = useId();

  useEffect(() => {
    const node = text.current;
    if (!node || expanded) return;
    const measure = () => setOverflows(node.scrollWidth > node.clientWidth);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [expanded, order]);

  return <td className={styles.itemsCell}>
    <p ref={text} id={id} className={styles.items} data-expanded={expanded}>{orderItemsText(order)}</p>
    {(overflows || expanded) && <button type="button" className={styles.itemsToggle} aria-controls={id}
      aria-expanded={expanded} aria-label={`주문 ${order.orderNo} 상품 ${expanded ? '접기' : '펼치기'}`}
      onClick={() => setExpanded(value => !value)}>{expanded ? '접기' : '펼치기'}</button>}
  </td>;
}

export default function OrdersPage({ service: providedService }: { service?: OrdersService }) {
  const operationalService = usePosSession()?.ordersService;
  const [service] = useState(() => {
    const resolved = providedService ?? operationalService;
    if (!resolved) throw new Error('주문 조회 서비스가 필요합니다.');
    return resolved;
  });
  const [bounds, setBounds] = useState<{ openedOn?: string; today?: string }>({});
  const today = bounds.today ?? seoulOrderDate();
  const params = useSellerQuery();
  const requestedDate = params.get('date');
  const validDate = requestedDate && isOrderDate(requestedDate) && requestedDate <= today;
  const date = validDate && requestedDate ? requestedDate : today;
  const minDate = bounds.openedOn ?? date;
  const effectiveDate = date < minDate ? minDate : date;
  const page = date === effectiveDate && (validDate || requestedDate === null) ? sellerPageParam(params.get('page')) : 1;
  const search = (params.get('q') ?? '').slice(0, searchLimit);
  const refundedOnly = params.get('refundedOnly') === 'true';
  const query = useMemo<OrdersQuery>(() => ({
    date: effectiveDate, channel: 'all', search, page, ...(refundedOnly ? { refundedOnly } : {}),
  }), [effectiveDate, search, page, refundedOnly]);
  const [refundMessage, setRefundMessage] = useState('');
  const [result, setResult] = useState<OrdersResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [refundOrder, setRefundOrder] = useState<SalesOrder | null>(null);
  const [refundedOrder, setRefundedOrder] = useState<SalesOrder | null>(null);
  const [showRefundNotice, setShowRefundNotice] = useState(false);
  const refundFocusId = useRef<string | null>(null);

  useEffect(() => {
    if (!refundOrder && refundFocusId.current) {
      document.getElementById(`order-${refundFocusId.current}`)?.focus();
      refundFocusId.current = null;
    }
  }, [refundOrder]);

  useEffect(() => {
    if (!refundedOrder) return;
    const timer = window.setTimeout(() => setShowRefundNotice(false), 4000);
    return () => window.clearTimeout(timer);
  }, [refundedOrder]);

  async function refund(restoreStock: boolean) {
    if (!refundOrder) return;
    try {
      const updated = await service.refundOrder(refundOrder.id, restoreStock);
      setResult(current => current && ({ ...current, orders: current.orders.map(order => order.id === updated.id ? updated : order) }));
      setRefundedOrder(updated);
      setShowRefundNotice(true);
      refundFocusId.current = updated.id;
    } catch (error) {
      if (!(error instanceof StoreApiError) || !['REFUND_PENDING', 'ORDER_ALREADY_REFUNDED'].includes(error.code)) throw error;
      setRefundMessage(error.message);
      setRetry(current => current + 1);
    }
  }

  useEffect(() => {
    let active = true;
    setLoading(true); setError(false); setResult(null);
    service.listOrders(query).then(data => {
      if (!active) return;
      setBounds(previous => ({ openedOn: data.openedOn ?? previous.openedOn, today: data.today ?? previous.today }));
      const lastPage = Math.max(1, Math.ceil(data.total / (data.pageSize ?? ORDERS_PAGE_SIZE)));
      if (query.page > lastPage) {
        replaceSellerQuery({ page: lastPage > 1 ? String(lastPage) : null });
        return;
      }
      setResult(data);
    })
      .catch(() => { if (active) setError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [service, query, retry]);

  function changeDate(date: string) {
    if (!isOrderDate(date) || date > today || date < minDate) return;
    replaceSellerQuery({ date, page: null });
  }
  function stepDate(delta: number) {
    const date = new Date(`${query.date}T12:00:00Z`);
    date.setUTCDate(date.getUTCDate() + delta);
    changeDate(date.toISOString().slice(0, 10));
  }
  function changeFilter(refundedOnly: boolean) {
    replaceSellerQuery({ date: query.date, refundedOnly: refundedOnly ? 'true' : null, page: null });
  }
  function movePage(page: number) {
    if (page === query.page) return;
    replaceSellerQuery({ date: query.date, page: page > 1 ? String(page) : null });
  }
  const pages = Math.max(1, Math.ceil((result?.total ?? 0) / (result?.pageSize ?? ORDERS_PAGE_SIZE)));

  return <div className={styles.page}>
    <PosHeader page="orders" initialHelp={false} />
    <main className={styles.body}>
      <div className={styles.dateRow}>
        <label className={styles.calendar}><CalendarIcon /><span className="sr-only">조회 날짜</span><input type="date" aria-label="조회 날짜" value={query.date} min={minDate} max={today} onChange={event => changeDate(event.target.value)} /></label>
        <button type="button" className={styles.dateButton} aria-label="이전 날짜" disabled={query.date <= minDate} onClick={() => stepDate(-1)}><Image src="/assets/icons/additional/Additional/Left-filled.svg" alt="" width={16} height={16} /></button>
        <h2>{dateTitle(query.date)}</h2>
        <button type="button" className={styles.dateButton} aria-label="다음 날짜" disabled={query.date >= today} onClick={() => stepDate(1)}><Image src="/assets/icons/additional/Additional/Right-filled.svg" alt="" width={16} height={16} /></button>
      </div>
      <div className={styles.filters}>
        <div className={styles.filtersGroup} role="group" aria-label="환불 상태">
          {filters.map(filter => <button key={filter.label} type="button"
            aria-pressed={Boolean(query.refundedOnly) === filter.refundedOnly}
            onClick={() => changeFilter(filter.refundedOnly)}>{filter.label}</button>)}
        </div>
        <SellerSearch variant="orders" value={query.search} maxLength={searchLimit}
          onChange={value => replaceSellerQuery({ date: query.date, q: value || null, page: null })} />
      </div>
      {result && result.total > 0 && <p className={styles.count} aria-live="polite">총 {result.total.toLocaleString('ko-KR')}건</p>}
      <section aria-label="주문 목록" aria-busy={loading}>
        {loading ? <SellerMessage>주문을 불러오는 중입니다.</SellerMessage>
          : error ? <SellerMessage onRetry={() => setRetry(current => current + 1)}>주문을 불러오지 못했어요.</SellerMessage>
            : result && !result.orders.length ? <SellerMessage>{query.search.trim() || query.refundedOnly ? '검색 결과가 없습니다.' : '주문 목록이 없습니다'}</SellerMessage>
              : result && <div className={styles.tableScroll}><table className={styles.table}>
                <caption className="sr-only">{dateTitle(query.date)} 주문 목록</caption>
                <colgroup><col className={styles.timeColumn} /><col className={styles.numberColumn} /><col /><col className={styles.methodColumn} /><col className={styles.amountColumn} /><col className={styles.refundColumn} /></colgroup>
                <thead><tr>{['주문시각', '주문번호', '상품명/옵션', '결제수단', '결제금액', '환불'].map(title => <th scope="col" key={title}>{title}</th>)}</tr></thead>
                <tbody>{result.orders.map(order => <tr key={order.id} id={`order-${order.id}`} tabIndex={-1}>
                  <td><time dateTime={order.orderedAt}>{sellerTime(order.orderedAt)}</time></td><td className={styles.orderNo}>{order.orderNo}</td>
                  <OrderItemsCell order={order} /><td className={styles.bold}>{orderPaymentLabels[order.paymentMethod]}</td><td className={styles.bold}>{formatWon(order.paymentAmount)}</td>
                  <td>{order.refundStatus === 'none' ? <button type="button" aria-describedby="refund-note" className={styles.refund} onClick={() => { setRefundedOrder(null); setRefundMessage(''); setRefundOrder(order); }}>환불신청</button> : <span className={styles.refundState}>{order.refundStatus === 'pending' ? '환불 대기' : '환불 완료'}</span>}</td>
                </tr>)}</tbody>
              </table></div>}
      </section>
      {result && <SellerPagination label="주문 페이지" page={result.page} pages={pages} onChange={movePage} />}
      <div className={styles.notes}>
        <p id="refund-note">온라인 주문은 결제 취소를 요청합니다. 현장 결제는 사용한 결제수단에서 별도로 환불해주세요.</p>
        {refundMessage && <p role="status">{refundMessage}</p>}
        {refundedOrder && refundedOrder.paymentMethod !== 'online' && <p>{manualRefundHelp[refundedOrder.paymentMethod]}</p>}
      </div>
    </main>
    {refundedOrder && showRefundNotice && <SellerToast>
      {refundedOrder.paymentMethod === 'online' ? '환불 처리되었습니다' : '결제수단에 맞는 방법으로 별도 환불을 진행해주세요'} ({refundedOrder.refundRestoreStock
        ? refundedOrder.stockNotRestored ? `재고에 추가하지 못한 항목 ${refundedOrder.stockNotRestored}개` : '재고 복원 완료'
        : '재고 유지'})
    </SellerToast>}
    {refundOrder && <RefundDialog orderNo={refundOrder.orderNo} onRefund={refund} onDismiss={() => setRefundOrder(null)} />}
  </div>;
}
