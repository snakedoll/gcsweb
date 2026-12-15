import Image from 'next/image';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { cn, formatPrice, formatWon } from '@/lib/utils';
import { truncate } from './truncate';
import styles from './product-card.module.css';

const nameLimit = 20;
const lowStockThreshold = 10;

export function formatProductQuantity(quantity: number) {
  return `${formatPrice(quantity)}개`;
}

export function formatProductStock(stock: number, total = false) {
  return `${total ? '총재고' : '재고'} ${formatProductQuantity(stock)}`;
}

type CardStock = {
  quantity: number;
  total?: boolean;
  optionCount?: number;
};

type ProductCardProps = {
  name: string;
  variant: 'recent' | 'management' | 'pos' | 'receipt' | 'qrshop';
  category?: string;
  isNew?: boolean;
  image?: { src?: string | null; cropped?: boolean };
  price?: number;
  description?: ReactNode;
  descriptionTitle?: string;
  stock?: CardStock;
  soldOut?: boolean;
  selectedCount?: number;
  receiptQuantity?: number;
  actions?: ReactNode;
  priceAccessory?: ReactNode;
  buttonProps?: Pick<ComponentPropsWithoutRef<'button'>,
    'aria-label' | 'aria-pressed' | 'aria-haspopup' | 'aria-expanded' | 'disabled' | 'onClick'>;
};

function ProductPhoto({ image, name, variant, soldOut }: {
  image: NonNullable<ProductCardProps['image']>;
  name: string;
  variant: ProductCardProps['variant'];
  soldOut: boolean;
}) {
  const isQrshop = variant === 'qrshop';
  const size = variant === 'recent' ? 140 : 210;
  const missingImage = !image.src && !isQrshop;

  return <span className={cn(styles.photo, image.src ? 'bg-neutral-4' : 'bg-orange-2')}
    role={missingImage ? 'img' : undefined} aria-label={missingImage ? '상품 이미지 없음' : undefined}>
    {image.src && (isQrshop ? (
      <Image src={image.src} alt="" fill sizes="(max-width: 430px) 46vw, 180px"
        className={cn(styles.image, soldOut && 'opacity-40')} />
    ) : (
      <Image src={image.src} alt={name} width={size} height={size} unoptimized
        className={cn(styles.image, image.cropped && styles.croppedImage)} />
    ))}
    {isQrshop && soldOut && <span className={styles.soldOutImage} aria-hidden="true">
      <Image src="/assets/qrshop/sold-out-badge.svg" alt="" fill sizes="67px" />
      <span className="relative typo-heading-small text-neutral-3">품절</span>
    </span>}
  </span>;
}

export default function ProductCard({
  name, variant, category, isNew, image, price, description, descriptionTitle,
  stock, soldOut = false, selectedCount = 0, receiptQuantity, actions, priceAccessory, buttonProps,
}: ProductCardProps) {
  const isPos = variant === 'pos';
  const isQrshop = variant === 'qrshop';
  const hasHeading = variant === 'recent' || variant === 'management';
  const InfoElement = hasHeading ? 'div' : 'span';
  const NameElement = variant === 'management' ? 'h2' : variant === 'recent' ? 'h3' : 'span';
  const displayName = <NameElement className={cn(styles.name, isQrshop && 'typo-body-xsmall-bold')} title={name}>{truncate(name, nameLimit)}</NameElement>;
  const tags = <>
    {isNew && <span className={styles.newTag}>NEW</span>}
    {category && <span className={styles.category} title={category}>{category}</span>}
  </>;
  const details = description && <span className={cn(styles.description, isQrshop && 'typo-body-xxsmall break-all whitespace-normal')}
    title={descriptionTitle}>{description}</span>;
  const content = <>
    {image && <ProductPhoto image={image} name={name} variant={variant} soldOut={soldOut} />}
    <InfoElement className={styles.info}>
      {isPos ? <>
        <span className={styles.tags}>{tags}{soldOut && <span className={styles.soldOutBadge}>품절</span>}</span>
        {displayName}
      </> : hasHeading ? (
        <div className={styles.titleRow}>{tags}{displayName}</div>
      ) : displayName}
      {isQrshop && details}
      {price !== undefined && <span className={styles.priceRow}>
        <span className={cn(styles.price, isQrshop && 'typo-body-xsmall-bold')}>{formatWon(price)}</span>{priceAccessory}
      </span>}
      {!isQrshop && details}
      {stock && <span className={styles.stockRow}>
        <span>{stock.optionCount !== undefined && `옵션 ${formatProductQuantity(stock.optionCount)} / `}
          {formatProductStock(stock.quantity, stock.total)}</span>
        {selectedCount > 0 && <span className={styles.count} aria-label={`선택 ${formatProductQuantity(selectedCount)}`}>{formatPrice(selectedCount)}</span>}
      </span>}
      {actions && <span className={styles.actions}>{actions}</span>}
    </InfoElement>
    {receiptQuantity !== undefined && <span className={styles.receiptQuantity}>{formatProductQuantity(receiptQuantity)}</span>}
  </>;

  const className = cn(styles.card, styles[variant]);
  if (buttonProps) {
    return <button type="button" {...buttonProps} className={className}
      data-sold-out={soldOut}
      data-low-stock={isPos ? Boolean(!soldOut && stock && stock.quantity > 0 && stock.quantity <= lowStockThreshold) : undefined}
      data-option-open={buttonProps['aria-expanded']}>{content}</button>;
  }

  return <li className={className}>{content}</li>;
}
