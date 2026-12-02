import ProductsPage from '@/components/sales-management/v2/products/ProductsPage';
export default function Page({ params }: { params: { onsiteProductId: string } }) {
  return <ProductsPage form productId={params.onsiteProductId} />;
}
