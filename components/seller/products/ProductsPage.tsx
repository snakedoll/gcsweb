'use client';

import SellerPagination from '../SellerPagination';
import SellerMessage from '../SellerMessage';
import SellerSearch from '../SellerSearch';
import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { sellerApiErrorMessage } from '@/lib/services/seller-store-api-service';
import type { SalesProduct, SalesStore } from '@/types/seller';
import { useRequiredSellerService } from '../SellerProvider';
import { sellerRoutes } from '@/lib/routes';
import ProductsShell from './ProductsShell';
import ProductGrid from './ProductGrid';
import ProductDialog from './ProductDialog';
import ProductForm from './ProductForm';
import { replaceSellerQuery, sellerPageParam, useSellerQuery } from '../hooks/useSellerQuery';
import styles from './products.module.css';

export default function ProductsPage({ form = false, productId }: { form?: boolean; productId?: string }) {
  const service = useRequiredSellerService();
  const [data, setData] = useState<{ products: SalesProduct[]; categories: string[]; store: SalesStore | null } | null>(null);
  const [newestProductId, setNewestProductId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const params = useSellerQuery();
  const query = params.get('q') ?? '';
  const requestedCategory = params.get('category') ?? '';
  const category = data?.categories.includes(requestedCategory) ? requestedCategory : '';
  const page = sellerPageParam(params.get('page'));
  const [filterOpen, setFilterOpen] = useState(false);
  const [deleting, setDeleting] = useState<SalesProduct | null>(null);
  const request = useRef(0);
  const filterRef = useRef<HTMLDivElement>(null);
  const refresh = useCallback(async () => {
    const current = ++request.current;
    const [result, categories, store] = await Promise.all([service.getProducts(), service.getCategories(), service.getStore()]);
    if (current === request.current) {
      setData({ products: result.items, categories, store });
      setError('');
    }
  }, [service]);
  useEffect(() => {
    void refresh().catch(error => setError(sellerApiErrorMessage(error, '상품을 불러오지 못했어요.')));
    const activeRequest = request;
    return () => { activeRequest.current++; };
  }, [refresh]);

  const filtered = (data?.products ?? []).filter(product => (!category || product.category === category) && product.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  const totalPages = Math.max(1, Math.ceil(filtered.length / 20));
  const currentPage = Math.min(page, totalPages);
  useEffect(() => {
    if (!form && data && page > totalPages) replaceSellerQuery({ page: totalPages > 1 ? String(totalPages) : null });
  }, [form, data, page, totalPages]);
  const editing = productId ? data?.products.find(product => product.id === productId) : undefined;
  function movePage(next: number) { replaceSellerQuery({ page: next > 1 ? String(next) : null }); document.getElementById('products-title')?.scrollIntoView({ block: 'start' }); }

  return <ProductsShell form={form}>
    {error ? <SellerMessage onRetry={() => {
      setError('');
      void refresh().catch(error => setError(sellerApiErrorMessage(error, '상품을 불러오지 못했어요.')));
    }}>{error}</SellerMessage>
      : !data ? <SellerMessage>상품을 불러오는 중입니다.</SellerMessage>
      : !data.store ? <SellerMessage>상점을 먼저 등록해주세요. <Link href={sellerRoutes.home}>판매 관리 홈으로</Link></SellerMessage>
      : form ? <>
        {productId && !editing ? <SellerMessage>상품을 찾을 수 없어요. <Link href={sellerRoutes.products}>전체 상품으로</Link></SellerMessage>
          : <ProductForm key={productId ?? 'new'} product={editing} storeId={data.store.id} categories={data.categories}
            service={service} onSaved={saved => {
              if (!editing) setNewestProductId(saved.id);
              return refresh();
            }} onCategoryCreated={name => setData(current => current ? { ...current, categories: [...new Set([...current.categories, name])] } : current)} />}
        {(!productId || editing) && <section className={styles.registered} aria-label="최근 등록된 상품">
          <h2>최근 등록된 상품</h2>
          {data.products.length ? <ProductGrid products={data.products.slice(0, 6)} newestProductId={productId ? null : newestProductId} onDelete={setDeleting} />
            : <SellerMessage variant="recent">아직 등록된 상품이 없습니다.</SellerMessage>}
        </section>}
      </> : <>
        <div className={styles.filters}>
          <div ref={filterRef} className={styles.filter} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFilterOpen(false); }}
            onKeyDown={event => { if (event.key === 'Escape') { setFilterOpen(false); filterRef.current?.querySelector('button')?.focus(); } }}>
            <button type="button" aria-label="카테고리 필터" aria-expanded={filterOpen} aria-controls="product-categories"
              className={filterOpen ? styles.filterActive : ''} onClick={() => setFilterOpen(!filterOpen)}>
              {category || '전체'}<Image src="/assets/icons/additional/Additional/Down-filled.svg" alt="" width={20} height={20} className={filterOpen ? styles.rotated : ''} />
            </button>
            {filterOpen && <div id="product-categories" className={styles.menu}>
              {['', ...data.categories].map(name => <button type="button" key={name} onClick={() => { replaceSellerQuery({ category: name || null, page: null }); setFilterOpen(false); filterRef.current?.querySelector('button')?.focus(); }}>{name || '전체'}</button>)}
            </div>}
          </div>
          <SellerSearch variant="products" value={query} onChange={value => replaceSellerQuery({ q: value || null, page: null })} />
        </div>
        {filtered.length ? <ProductGrid products={filtered.slice((currentPage - 1) * 20, currentPage * 20)} onDelete={setDeleting} />
          : <SellerMessage variant="products">{data.products.length ? '검색 결과가 없습니다.' : '아직 등록된 상품이 없습니다.'}</SellerMessage>}
        <SellerPagination label="페이지네이션" page={currentPage} pages={totalPages} onChange={movePage} />
      </>}
    {deleting && <ProductDialog kind="delete" onDismiss={() => setDeleting(null)} onConfirm={async () => { await service.deleteProduct(deleting.id); await refresh(); }} />}
  </ProductsShell>;
}
