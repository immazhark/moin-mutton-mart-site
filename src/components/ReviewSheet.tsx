import { Check, Copy, MessageCircle, Phone, Trash2, X } from 'lucide-react';
import { useState, type RefObject } from 'react';
import {
  MAX_LINE_NOTE,
  MAX_ORDER_NOTE,
  buildWhatsAppUrl,
  formatRequest,
  linkFits,
  type Fulfilment,
  type Product,
  type Selection,
} from '../lib/order/order';
import type { Limits, Reconciled } from '../lib/catalogue/live';
import Stepper from './Stepper';

const FULFILMENT_OPTIONS: { value: Fulfilment; label: string }[] = [
  { value: 'pickup', label: 'Pickup' },
  { value: 'delivery', label: 'Delivery' },
  { value: 'discuss', label: 'Not sure yet' },
];

interface Props {
  dialogRef: RefObject<HTMLDialogElement | null>;
  products: readonly Product[];
  items: Selection[];
  onChange: (id: string, delta: -1 | 1) => void;
  onRemove: (id: string) => void;
  onNote: (id: string, note: string) => void;
  onClose: () => void;
  /** Result of the live availability check; drives whether the request link may be offered. */
  live: {
    status: 'unconfigured' | 'checking' | 'ok' | 'failed';
    pending: Reconciled;
    stale: boolean;
    limits: (p: Product) => Limits;
    onApply: () => void;
    onRecheck: () => void;
  };
}

export default function ReviewSheet({ dialogRef, products, items, onChange, onRemove, onNote, onClose, live }: Props) {
  const [fulfilment, setFulfilment] = useState<Fulfilment>('discuss');
  const [orderNote, setOrderNote] = useState('');
  const [copyState, setCopyState] = useState<'idle' | 'done' | 'failed'>('idle');
  const [otherOpen, setOtherOpen] = useState<Set<string>>(new Set());

  const message = items.length ? formatRequest(products, items, fulfilment, orderNote) : '';
  const fits = message !== '' && linkFits(message);
  const { status, pending } = live;
  // Link only on a fresh, clean check (or an explicit unpriced fallback when no check is possible).
  const gate: 'link' | 'checking' | 'recheck' | 'changes' | 'closed' =
    status === 'checking' ? 'checking'
    : status !== 'ok' ? 'link'
    : pending.blocked ? 'closed'
    : pending.notes.length ? 'changes'
    : live.stale ? 'recheck'
    : 'link';
  const canLink = fits && gate === 'link';

  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      setCopyState('done');
    } catch {
      setCopyState('failed');
    }
  }

  return (
    <dialog ref={dialogRef} className="sheet" aria-labelledby="sheet-title" onClose={onClose}>
      <div className="sheet-head">
        <h2 id="sheet-title">Your request</h2>
        <button type="button" className="icon-btn" aria-label="Close" onClick={() => dialogRef.current?.close()}>
          <X size={22} aria-hidden="true" />
        </button>
      </div>

      {items.length === 0 ? (
        <div className="empty">
          <p>Nothing selected yet.</p>
          <button type="button" className="btn-primary" onClick={() => dialogRef.current?.close()}>
            Back to the counter
          </button>
        </div>
      ) : (
        <>
          <ul className="lines">
            {items.map((s) => {
              const p = products.find((x) => x.id === s.productId)!;
              const chips = p.cuts ?? [];
              const showOther = chips.length === 0 || otherOpen.has(p.id) || (s.note !== '' && !chips.includes(s.note));
              return (
                <li key={p.id} className="line">
                  <div className="line-top">
                    <h3>{p.name}</h3>
                    <button type="button" className="link-btn" aria-label={`Remove ${p.name}`} onClick={() => onRemove(p.id)}>
                      <Trash2 size={16} aria-hidden="true" /> Remove
                    </button>
                  </div>
                  <Stepper product={p} quantity={s.quantity} limits={live.limits(p)} onChange={(d) => onChange(p.id, d)} />
                  {chips.length > 0 && (
                    <div className="chips" role="group" aria-label={`Cut for ${p.name}`}>
                      {chips.map((c) => (
                        <button key={c} type="button" className="chip" aria-pressed={s.note === c} onClick={() => onNote(p.id, s.note === c ? '' : c)}>
                          {c}
                        </button>
                      ))}
                      <button
                        type="button"
                        className="chip"
                        aria-pressed={showOther}
                        onClick={() => setOtherOpen((o) => new Set(o).add(p.id))}
                      >
                        Other
                      </button>
                    </div>
                  )}
                  {showOther && (
                    <label className="field">
                      <span>{chips.length ? 'Other preference' : 'Cut or preparation (optional)'}</span>
                      <input maxLength={MAX_LINE_NOTE} value={s.note} onChange={(e) => onNote(p.id, e.target.value)} />
                    </label>
                  )}
                </li>
              );
            })}
          </ul>

          <fieldset className="fulfil">
            <legend>Pickup or delivery</legend>
            <div className="segmented">
              {FULFILMENT_OPTIONS.map((o) => (
                <button key={o.value} type="button" aria-pressed={fulfilment === o.value} onClick={() => setFulfilment(o.value)}>
                  {o.label}
                </button>
              ))}
            </div>
          </fieldset>

          <details className="note">
            <summary>Add a note (optional)</summary>
            <label className="field">
              <span className="sr-only">Order note</span>
              <textarea maxLength={MAX_ORDER_NOTE} value={orderNote} onChange={(e) => setOrderNote(e.target.value)} />
            </label>
          </details>

          <p className="qualify">
            No payment here. Rates, availability and final weight are confirmed by the shop.
          </p>

          {gate === 'checking' && (
            <p className="qualify" role="status">Checking today’s availability…</p>
          )}
          {gate === 'closed' && (
            <p className="qualify" role="alert">The shop is not taking online requests right now. Please call instead.</p>
          )}
          {gate === 'changes' && (
            <div className="qualify" role="alert">
              <p>The shop’s availability changed since you added these:</p>
              <ul>{pending.notes.map((n) => <li key={n}>{n}</li>)}</ul>
              <button type="button" className="btn-primary" onClick={live.onApply}>Update my request</button>
            </div>
          )}
          {gate === 'recheck' && (
            <button type="button" className="btn-primary" onClick={live.onRecheck}>Check availability again</button>
          )}
          {status === 'failed' && (
            <p className="qualify" role="status">
              Could not check today’s availability. You can still send this request; the shop will confirm everything.
            </p>
          )}
          {gate === 'link' && (canLink ? (
            <a className="btn-primary whatsapp" href={buildWhatsAppUrl(message)} target="_blank" rel="noopener noreferrer">
              <MessageCircle size={20} aria-hidden="true" /> Continue on WhatsApp
            </a>
          ) : (
            <p className="qualify" role="alert">
              This request is too long for a WhatsApp link. Copy it and paste it into WhatsApp, or call the shop.
            </p>
          ))}
          <p className="destination">Opens a chat with +91 81437 30054. You send the message yourself.</p>

          <div className="fallbacks">
            <button type="button" className="btn-secondary" onClick={copy}>
              {copyState === 'done' ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />} Copy request
            </button>
            <a className="btn-secondary" href="tel:+918143730054">
              <Phone size={18} aria-hidden="true" /> Call instead
            </a>
          </div>
          <p role="status" className="copy-status">
            {copyState === 'done' && 'Copied. Paste it into your chat with the shop.'}
            {copyState === 'failed' && 'Copy is unavailable here. Select the text below instead.'}
          </p>
          {copyState === 'failed' && <textarea className="copy-fallback" aria-label="Request text" readOnly value={message} />}
        </>
      )}
    </dialog>
  );
}
