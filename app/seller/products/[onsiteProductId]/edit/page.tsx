import ProductsPage from '@/components/sales-management/v2/products/ProductsPage';
export const metadata = { title: '상품 수정 | GCS' };
export default function Page({ params }: { params: { onsiteProductId: string } }) {
  return <ProductsPage form productId={params.onsiteProductId} />;
}
