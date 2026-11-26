import { Plus } from 'lucide-react';
import type { Limits } from '../lib/catalogue/live';
import type { Product } from '../lib/order/order';
import Stepper from './Stepper';

function unitHint(p: Product): string {
  if (p.unit === 'g') return `By weight · from ${p.step >= 1000 ? `${p.step / 1000} kg` : `${p.step} g`}`;
  if (p.unit === 'set') return p.setContents ? `Per set · ${p.setContents}` : 'Per set';
  return 'Per piece';
}

interface Props {
  product: Product;
  quantity: number | undefined;
  state: 'open' | 'sold_out' | 'closed';
  limits: Limits;
  onChange: (id: string, delta: -1 | 1) => void;
}

export default function ProductCard({ product: p, quantity, state, limits, onChange }: Props) {
  return (
    <article className="item" data-in-basket={quantity ? 'true' : 'false'}>
      {p.image ? (
        <div className="item-media" data-sample={p.sample}>
          <img
            src={p.image}
            width={76}
            height={76}
            loading="lazy"
            decoding="async"
            alt={p.sample === 'photo' ? `${p.name}: sample photo` : p.sample === 'drawing' ? '' : `${p.name}, from the shop`}
          />
          {p.sample === 'photo' && <span className="sample-tag">Sample</span>}
        </div>
      ) : (
        // Monogram until the shop's own photograph arrives; decorative, the name sits beside it.
        <div className="item-media monogram" aria-hidden="true">
          <b>{p.name[0]}</b>
        </div>
      )}
      <div className="item-main">
        <h3>{p.name}</h3>
        <p className="unit-hint">{unitHint(p)}</p>
      </div>
      <div className="item-action">
        {state === 'sold_out' ? (
          <span className="sold-out">Sold out</span>
        ) : quantity ? (
          <Stepper product={p} quantity={quantity} limits={limits} onChange={(d) => onChange(p.id, d)} />
        ) : (
          <button type="button" className="add" aria-label={`Add ${p.name}`} disabled={state === 'closed'} onClick={() => onChange(p.id, 1)}>
            <Plus size={18} aria-hidden="true" /> Add
          </button>
        )}
      </div>
    </article>
  );
}
