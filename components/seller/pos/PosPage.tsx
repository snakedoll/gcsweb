'use client';

import { stockLimitMessage } from '@/lib/services/catalog-messages';
import SellerMessage from '../SellerMessage';
import SellerToast, { useToastTimeout } from '../SellerToast';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import Button from '@/components/ui/button/Button';
import ProductCard, { formatProductStock } from '@/components/ui/common/ProductCard';
import { createPosLine, getPosStock, posLineDiscount, posLineKey, posLineSubtotal, PosStockChangedError, type PosCartLine, type PosPaymentMethod, type PosService } from '@/lib/services/pos-service';
import { formatWon } from '@/lib/utils';
import type { SalesProduct } from '@/types/seller';
import { withOperationalStore } from '@/lib/services/seller-api-client';
import { sellerRoutes } from '@/lib/routes';
import { usePosSession, usePosService } from './PosProvider';
import PosDiscountForm from './PosDiscountForm';
import PosHeader from './PosHeader';
import { discountedLine, loadDiscounts, saveDiscounts, type ProductDiscounts } from './product-discounts';
import { replaceSellerQuery, useSellerQuery } from '../hooks/useSellerQuery';
import styles from './pos.module.css';

const assets = '/assets/seller/pos';
const methods = [{ id: 'card', label: '카드' }, { id: 'cash', label: '현금' }, { id: 'transfer', label: '계좌이체' }] as const;

function StepIcon({ plus = false }: { plus?: boolean }) {
  return <Image src={plus ? '/assets/icons/light/plus.svg' : '/assets/icons/light/minus.svg'} alt="" width={25} height={25} />;
}

export default function PosPage({ service: providedService, accountId }: { service?: PosService; accountId?: string }) {
  const service = usePosService(providedService);
  const session = usePosSession();
  const storeSlug = session?.storeSlug;
  const [products, setProducts] = useState<SalesProduct[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const requestedCategory = useSellerQuery().get('category');
  const [lines, setLines] = useState<PosCartLine[]>([]);
  const [optionProduct, setOptionProduct] = useState<SalesProduct | null>(null);
  const optionTrigger = useRef<HTMLButtonElement | null>(null);
  const optionClose = useRef<HTMLButtonElement>(null);
  const [method, setMethod] = useState<PosPaymentMethod | null>(null);
  const [discountSelection, setDiscountSelection] = useState<Set<string> | null>(null);
  const discountTrigger = useRef<HTMLButtonElement>(null);
  const [rules, setRules] = useState<ProductDiscounts>(new Map());
  const cart = lines.map(line => discountedLine(line, rules.get(line.productId)));
  const editingDiscount = discountSelection !== null;
  const [pending, setPending] = useState(false);
  const completing = useRef(false);
  const [notice, setNotice] = useState<{ text: string } | null>(null);
  const subtotal = cart.reduce((sum, line) => sum + posLineSubtotal(line), 0);
  const discount = cart.reduce((sum, line) => sum + posLineDiscount(line), 0);
  const selectedProducts = products?.filter(product => discountSelection?.has(product.id)) ?? [];
  const total = subtotal - discount;

  useEffect(() => {
    let active = true;
    service.getCatalog().then(data => {
      if (!active) return;
      setProducts(data);
      setRules(loadDiscounts(data));
    }).catch(() => { if (active) setLoadError(true); });
    return () => { active = false; };
  }, [service]);

  useToastTimeout(notice, setNotice);

  useEffect(() => {
    if (!editingDiscount) return;
    function cancel(event: KeyboardEvent) {
      if (event.key === 'Escape' && !event.defaultPrevented) finishDiscount();
    }
    window.addEventListener('keydown', cancel);
    return () => window.removeEventListener('keydown', cancel);
  }, [editingDiscount]);

  useEffect(() => {
    if (!optionProduct) return;
    optionClose.current?.focus();
    function handleEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      setOptionProduct(null);
      optionTrigger.current?.focus();
    }
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [optionProduct]);

  function closeOptions() {
    setOptionProduct(null);
    optionTrigger.current?.focus();
  }

  function updateCart(next: PosCartLine[]) {
    if (completing.current) return false;
    // Removing/decreasing stale lines must remain possible after a catalog refresh.
    const onlyDecreasing = next.every(line => line.quantity <= (cart.find(item => posLineKey(item) === posLineKey(line))?.quantity ?? 0));
    if (!onlyDecreasing) {
      for (const line of next) {
        const product = products?.find(item => item.id === line.productId);
        const productQuantity = next.filter(item => item.productId === line.productId).reduce((sum, item) => sum + item.quantity, 0);
        if (!product || line.quantity > getPosStock(product, line.optionId) || productQuantity > product.stock) {
          setNotice({ text: stockLimitMessage });
          return false;
        }
      }
    }
    setLines(next);
    setNotice(null);
    return true;
  }

  function addLines(additions: PosCartLine[]) {
    const next = lines.map(line => ({ ...line }));
    for (const line of additions) {
      const existing = next.find(item => posLineKey(item) === posLineKey(line));
      if (existing) {
        existing.quantity += 1;
      }
      else next.push(line);
    }
    return updateCart(next);
  }

  function changeQuantity(line: PosCartLine, delta: number) {
    updateCart(lines.map(item => {
      if (posLineKey(item) !== posLineKey(line)) return item;
      return { ...item, quantity: item.quantity + delta };
    }).filter(item => item.quantity > 0));
  }

  function finishDiscount() {
    setDiscountSelection(null);
    requestAnimationFrame(() => discountTrigger.current?.focus());
  }

  function updateDiscounts(next: ProductDiscounts) {
    saveDiscounts(products?.[0]?.storeId, next);
    setRules(next);
  }

  function toggleProduct(key: string, checked: boolean) {
    setDiscountSelection(current => {
      if (!current) return current;
      const next = new Set(current);
      if (checked) next.add(key);
      else next.delete(key);
      return next;
    });
  }

  async function completeSale() {
    if (!method || !cart.length || completing.current) return;
    completing.current = true;
    setPending(true);
    setOptionProduct(null);
    setNotice(null);
    try {
      const result = await service.completeSale(cart, method);
      setNotice({ text: `주문이 완료되었습니다. 주문 번호 [${result.orderCode}]` });
      setLines([]);
      setMethod(null);
      // The receipt is already committed even if refreshing the catalog fails.
      try { setProducts(await service.getCatalog()); }
      catch { setProducts(null); setLoadError(true); }
    } catch (error) {
      if (error instanceof PosStockChangedError) {
        const unavailable = new Set(error.unavailableLineKeys);
        const names = error.items.length ? error.items.map(item => `${item.name}${item.optionName ? `(${item.optionName})` : ''}`)
          : cart.filter(line => unavailable.has(posLineKey(line)))
            .map(line => `${line.productName}${line.option ? `(${line.option})` : ''}`);
        setLines(current => current.filter(line => !unavailable.has(posLineKey(line))));
        const summary = names.length === 1 ? `[${names[0]}]` : names.join(' / ');
        setNotice({ text: `${summary}가 품절되었습니다. 해당 상품은 자동으로 제외됩니다.` });
      } else {
        setNotice({ text: error instanceof Error ? error.message : '결제완료 처리에 실패했어요. 다시 시도해주세요.' });
      }
      try { setProducts(await service.getCatalog()); } catch { /* Keep the cart available for retry. */ }
    } finally {
      completing.current = false;
      setPending(false);
    }
  }

  const categories = [...new Set(products?.map(product => product.category).filter(Boolean))];
  const category = requestedCategory && categories.includes(requestedCategory) ? requestedCategory : null;

  return <div className={styles.page}>
    <PosHeader pending={pending} accountId={accountId} />

    <main className={styles.body}>
      <section className={styles.products} aria-label="POS 상품">
        <div className={styles.categoryRow}>
          <div className={styles.categories} role="group" aria-label="상품 카테고리">
            <button type="button" aria-pressed={category === null} onClick={() => replaceSellerQuery({ category: null })}>전체</button>
            {categories.map(name => <button key={name} type="button" aria-pressed={category === name} onClick={() => replaceSellerQuery({ category: name })}>{name}</button>)}
          </div>
          <div className={styles.tools}>
            {process.env.NEXT_PUBLIC_POS_DISCOUNT === 'true' &&
              <button ref={discountTrigger} type="button" className={styles.edit} disabled={pending || !products?.length}
                aria-pressed={editingDiscount} onClick={() => {
                  setOptionProduct(null);
                  setDiscountSelection(editingDiscount ? null : new Set());
                }}>할인</button>}
            <Link href={withOperationalStore(sellerRoutes.exposure, storeSlug)} className={styles.edit}>편집</Link>
          </div>
        </div>

        {loadError ? <SellerMessage onRetry={async () => {
          setLoadError(false);
          try { const data = await service.getCatalog(); setProducts(data); setRules(loadDiscounts(data)); } catch { setLoadError(true); }
        }}>상품 정보를 불러오지 못했어요.</SellerMessage>
          : !products ? <SellerMessage>상품을 불러오는 중입니다.</SellerMessage>
          : !products.length ? <SellerMessage>노출 중인 상품이 없습니다.{session?.role !== 'STAFF' && <Link href={sellerRoutes.products}>상품 관리로 이동</Link>}</SellerMessage>
            : <ul className={styles.grid} data-panel={!!selectedProducts.length} aria-label="POS 상품 목록">
              {products.filter(product => category === null || product.category === category).map(product => {
                const optionStock = product.options.reduce((sum, option) => sum + Math.max(0, option.stock), 0);
                const stock = Math.max(0, product.options.length ? Math.min(product.stock, optionStock) : product.stock);
                const soldOut = stock === 0;
                const count = cart.filter(line => line.productId === product.id).reduce((sum, line) => sum + line.quantity, 0);
                const rule = rules.get(product.id);
                const checked = discountSelection?.has(product.id);
                const selectable = editingDiscount && !soldOut && !rule;
                return <li key={product.id} data-selectable={selectable}>
                  <ProductCard variant="pos" name={product.name} category={product.category}
                    stock={{ quantity: stock }} soldOut={soldOut} selectedCount={editingDiscount ? 0 : count}
                    description={rule && <span className={styles.badge}>{rule.value.toLocaleString('ko-KR')}{rule.unit} 할인</span>}
                    buttonProps={{
                      disabled: soldOut || pending || (editingDiscount && !!rule),
                      'aria-pressed': selectable ? checked : undefined,
                      'aria-haspopup': !editingDiscount && product.options.length ? 'dialog' : undefined,
                      'aria-expanded': !editingDiscount && product.options.length ? optionProduct?.id === product.id : undefined,
                      'aria-label': `${product.name}, ${formatProductStock(stock)}${soldOut ? ', 품절' : ''}`,
                      onClick: event => {
                        if (editingDiscount) {
                          toggleProduct(product.id, !checked);
                        } else if (product.options.length) {
                          optionTrigger.current = event.currentTarget;
                          setOptionProduct(product);
                        } else addLines([createPosLine(product)]);
                      },
                    }} />
                  {editingDiscount && rule && <button type="button" className={styles.reset}
                    aria-label={product.name + ' 할인 초기화'} onClick={() => {
                      const next = new Map(rules);
                      next.delete(product.id);
                      updateDiscounts(next);
                    }}>↻</button>}
                </li>;
              })}
            </ul>}
        {selectedProducts.length > 0 && <PosDiscountForm count={selectedProducts.length}
          limit={Math.min(...selectedProducts.map(product => product.price))}
          onCancel={finishDiscount} onApply={rule => {
            const next = new Map(rules);
            for (const product of selectedProducts) next.set(product.id, rule);
            updateDiscounts(next);
            finishDiscount();
          }} />}
        {optionProduct && <>
          <div className={styles.optionBackdrop} role="presentation" onClick={closeOptions} />
          <section className={styles.optionPanel} role="dialog" aria-labelledby="pos-option-title">
            <div className={styles.optionHeading}>
              <h2 id="pos-option-title">{optionProduct.name}</h2>
              <button ref={optionClose} type="button" aria-label="옵션창 닫기" onClick={closeOptions}>
                <span className={styles.optionCloseIcon} aria-hidden="true" />
              </button>
            </div>
            <ul className={styles.optionGrid}>
              {optionProduct.options.map(option => {
                const count = cart.find(line => line.productId === optionProduct.id && line.optionId === option.id)?.quantity ?? 0;
                const stock = getPosStock(optionProduct, option.id);
                const soldOut = stock <= 0;
                const atLimit = count >= stock;
                return <li key={option.id}>
                  <button type="button" className={styles.optionCard} disabled={atLimit} data-sold-out={soldOut}
                    onClick={() => addLines([createPosLine(optionProduct, option.id)])}>
                    <span className={styles.optionCardRow}>
                      <strong>{option.name}</strong>
                      {soldOut ? <span className={styles.optionSoldOut}>품절</span>
                        : count > 0 && <span className={styles.count} aria-label={`선택 ${count}개`}>{count}</span>}
                    </span>
                    <span className={styles.optionCardRow}>
                      <strong>재고 {stock.toLocaleString('ko-KR')}개</strong>
                      {option.price > 0 && <span>+ {formatWon(option.price)}</span>}
                    </span>
                  </button>
                </li>;
              })}
            </ul>
          </section>
        </>}
      </section>

      <aside className={styles.cart} data-option-open={!!optionProduct} aria-label="POS 장바구니" aria-busy={pending}>
        {cart.length ? <ul className={styles.cartList} aria-label="선택 상품">
          {cart.map(line => <li key={posLineKey(line)}>
            <div className={styles.lineName}><h2>{line.productName}</h2>
              <button type="button" aria-label={`${line.productName} ${line.option ?? ''} 제거`} disabled={pending} onClick={() => updateCart(lines.filter(item => posLineKey(item) !== posLineKey(line)))}>
                <Image src={`${assets}/remove.svg`} alt="" width={20} height={20} />
              </button>
            </div>
            {line.option && <p className={styles.option}>{line.option}</p>}
            <div className={styles.linePrice}>
              <p>{formatWon(posLineSubtotal(line) - posLineDiscount(line))}</p>
              <div className={styles.stepper} role="group" aria-label={`${line.productName} ${line.option ?? ''} 수량`}>
                <button type="button" aria-label="수량 줄이기" disabled={pending} onClick={() => changeQuantity(line, -1)}><StepIcon /></button>
                <span aria-label="수량">{line.quantity}</span>
                <button type="button" aria-label="수량 늘리기" disabled={pending} onClick={() => changeQuantity(line, 1)}><StepIcon plus /></button>
              </div>
            </div>
            {posLineDiscount(line) > 0 && <p className={styles.lineDiscount}>기존: {formatWon(posLineSubtotal(line))} / 할인: {formatWon(posLineDiscount(line))}</p>}
          </li>)}
        </ul> : <p className={styles.cartEmpty}>상품을 선택해주세요</p>}
        <div className={styles.payment}>
          <div className={styles.amount}><h2>결제 금액</h2><p data-empty={!cart.length} aria-label="결제 금액">{formatWon(total)}</p></div>
          <div className={styles.methods} role="group" aria-label="결제수단">
            {methods.map(item => <Button type="button" key={item.id} size="s" color="white" disabled={pending}
              aria-pressed={method === item.id} onClick={() => setMethod(item.id)}>{item.label}</Button>)}
          </div>
          <div className={styles.paymentActions}>
            <Button type="button" color="orange" status={!cart.length || !method || pending || editingDiscount || loadError ? 'disabled' : 'default'}
              onClick={completeSale}>{pending ? '처리 중' : '결제완료'}</Button>
          </div>
        </div>
      </aside>
    </main>
    {notice && <SellerToast>{notice.text}</SellerToast>}
  </div>;
}
