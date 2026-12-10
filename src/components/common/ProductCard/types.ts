export interface ProductCardProps {
  id: string;
  name: string;
  price: number;
  /** Currency code of `price` and `comparePrice`. Callers pass the store currency; left out, the store currency is used. */
  currency?: string;
  image?: string;
  /** All pictures — with more than one, the card becomes a swipeable gallery with dots */
  images?: string[];
  brand?: string;
  weight?: string;
  unit?: string;
  category?: string;
  comparePrice?: number;
  /** Short tag for an extra offer that applies to this product, e.g. "Extra 10% off" */
  offerLabel?: string;
  rating?: number;
  reviewCount?: number;
  stock?: number;
  /** Product has variants with different prices — show "From X" */
  priceFrom?: boolean;
  /** Product has several variants — the card links to the product page instead of adding directly */
  selectOptions?: boolean;
  /** Small labels over the bottom-left of the picture, e.g. "Bestseller" or a stone name */
  tags?: string[];
  isWishlisted?: boolean;
  cartQty?: number;
  loading?: boolean;
  /** Above-the-fold card: load its image right away at high priority instead of lazily */
  priority?: boolean;
  onAddToCart?: (id: string, qty?: number) => void;
  onUpdateQty?: (id: string, qty: number) => void;
  onToggleWishlist?: (id: string) => void;
  onClick?: (id: string) => void;
  className?: string;
}
