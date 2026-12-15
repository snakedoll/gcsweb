import Link from 'next/link';
import Button from '@/components/ui/button/Button';
import ProductCard from '@/components/ui/common/ProductCard';
import type { SalesProduct } from '@/types/seller';
import { sellerRoutes } from '@/lib/routes';
import { formatPrice } from '@/lib/utils';
import { productAssets } from './ProductsShell';
import styles from './products.module.css';

export default function ProductGrid({ products, newestProductId, onDelete }: {
  products: SalesProduct[]; newestProductId?: string | null; onDelete: (product: SalesProduct) => void;
}) {
  return <ul className={styles.grid} aria-label="상품 목록">
    {products.map(product => {
      const optionSummary = product.options.map(option => `${option.name}(${formatPrice(option.stock)})`).join(', ');
      return <ProductCard key={product.id} variant="management" name={product.name}
        category={product.category} isNew={newestProductId === product.id}
        image={{ src: product.imageUrl, cropped: product.imageUrl === `${productAssets}/bag.png` }}
        price={product.price} description={optionSummary} descriptionTitle={optionSummary}
        stock={{ quantity: product.stock, total: true }}
        actions={<>
          <Link href={sellerRoutes.editProduct(product.id)} aria-label={`${product.name} 수정`}>수정</Link>
          {!product.hasSalesHistory && <Button color="white" size="s" onClick={() => onDelete(product)} aria-label={`${product.name} 삭제`}>삭제</Button>}
        </>} />;
    })}
  </ul>;
}
