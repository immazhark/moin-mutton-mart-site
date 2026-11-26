import { Minus, Plus } from 'lucide-react';
import type { Limits } from '../lib/catalogue/live';
import { formatQuantity, type Product } from '../lib/order/order';

interface Props {
  product: Product;
  quantity: number;
  /** Live quantity options; defaults to the product's own step and maximum. */
  limits?: Limits;
  onChange: (delta: -1 | 1) => void;
}

export default function Stepper({ product, quantity, limits, onChange }: Props) {
  const { step, max } = limits ?? { step: product.step, max: product.max };
  return (
    <div className="stepper">
      <button type="button" aria-label={`Reduce ${product.name}`} onClick={() => onChange(-1)}>
        <Minus size={18} aria-hidden="true" />
      </button>
      <output aria-live="polite">{formatQuantity(product, quantity)}</output>
      <button
        type="button"
        aria-label={`Increase ${product.name}`}
        disabled={quantity + step > max}
        onClick={() => onChange(1)}
      >
        <Plus size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
