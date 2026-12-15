import MaskIcon from '@/components/ui/common/MaskIcon';
import ProductCard from '@/components/ui/common/ProductCard';
import type { QrshopProduct } from '@/types/qrshop';

type QrshopProductCardProps = {
  product: QrshopProduct;
  optionNames?: string[];
  selected: boolean;
  soldOut?: boolean;
  disabled?: boolean;
  onSelect: () => void;
};

export default function QrshopProductCard({ product, optionNames, selected, soldOut = false, disabled = false, onSelect }: QrshopProductCardProps) {
  const visibleOptionNames = optionNames?.filter(Boolean) ?? (product.option ? [product.option] : []);
  return <ProductCard variant="qrshop" name={product.name} image={{ src: product.imageUrl }}
    price={product.price} soldOut={soldOut}
    description={visibleOptionNames.length ? visibleOptionNames.map((option, index) =>
      <span key={option}>{index ? ' • ' : ''}{option}</span>) : '단일 옵션'}
    priceAccessory={!soldOut && selected && <span role="img" aria-label="장바구니에 담김" className="flex shrink-0">
      <MaskIcon src="/assets/icons/filled/Filled/Bag 3.svg" size={20} className="text-orange-5" />
    </span>}
    buttonProps={{
      disabled,
      'aria-pressed': selected,
      'aria-label': `${product.name} ${visibleOptionNames.join(' ')} ${soldOut ? '품절' : '담기'}`,
      onClick: onSelect,
    }} />;
}
