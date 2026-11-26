import { Search, ShoppingBasket } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { categories, products } from '../data/products';
import { FRESH_MS, limitsFor, productState, reconcile } from '../lib/catalogue/live';
import { readCatalogue } from '../lib/catalogue/rest';
import type { Catalogue as LiveCatalogue } from '../lib/catalogue/schema';
import type { Selection } from '../lib/order/order';
import { STORAGE_KEY, decodeDraft, encodeDraft } from '../lib/order/storage';
import ProductCard from './ProductCard';
import ReviewSheet from './ReviewSheet';

const PROJECT_ID = import.meta.env.PUBLIC_FIREBASE_PROJECT_ID as string | undefined;
const FIRESTORE_BASE = import.meta.env.PUBLIC_FIRESTORE_BASE as string | undefined;
export type LiveStatus = 'unconfigured' | 'checking' | 'ok' | 'failed';

export default function Catalogue() {
  const [category, setCategory] = useState<(typeof categories)[number]>('All');
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<Selection[]>([]);
  const [restored, setRestored] = useState(false);
  const [live, setLive] = useState<LiveCatalogue | null>(null);
  const [status, setStatus] = useState<LiveStatus>(PROJECT_ID ? 'checking' : 'unconfigured');
  const [checkedAt, setCheckedAt] = useState(0);
  const [now, setNow] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  const inflight = useRef<Promise<void> | null>(null);
  const lastCheck = useRef(0);
  const startedAt = useRef(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);

  // Restore once. Storage can be denied or corrupt; the basket then simply starts empty.
  useEffect(() => {
    try {
      const draft = decodeDraft(localStorage.getItem(STORAGE_KEY), products);
      if (draft) {
        startedAt.current = draft.startedAt;
        setItems(draft.items);
      }
    } catch {
      /* continue in memory */
    }
    setRestored(true);
  }, []);

  // Persist without moving the retention clock: it starts with the first item only.
  useEffect(() => {
    if (!restored) return;
    try {
      if (items.length === 0) {
        startedAt.current = 0;
        localStorage.removeItem(STORAGE_KEY);
      } else {
        startedAt.current ||= Date.now();
        localStorage.setItem(STORAGE_KEY, encodeDraft(items, startedAt.current));
      }
    } catch {
      /* no persistence available */
    }
  }, [items, restored]);

  // One read per check, deduplicated. A failed check never keeps old rates: `live` stays as last good
  // only for availability display, and the sheet falls back to an explicit "shop will confirm" request.
  function refresh(): Promise<void> {
    if (!PROJECT_ID) return Promise.resolve();
    if (inflight.current) return inflight.current;
    setStatus('checking');
    inflight.current = readCatalogue(products, { projectId: PROJECT_ID, base: FIRESTORE_BASE })
      .then((c) => {
        setLive(c);
        setStatus('ok');
      })
      .catch(() => {
        setLive(null);
        setStatus('failed');
      })
      .finally(() => {
        lastCheck.current = Date.now();
        setCheckedAt(lastCheck.current);
        setNow(lastCheck.current);
        inflight.current = null;
      });
    return inflight.current;
  }

  // Once on entry, then again on tab return only if the last check is older than a minute.
  useEffect(() => {
    void refresh();
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastCheck.current > FRESH_MS) void refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  // While the sheet is open, re-render so an aging check is noticed.
  useEffect(() => {
    if (!sheetOpen) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 10_000);
    return () => clearInterval(t);
  }, [sheetOpen]);

  function change(id: string, delta: -1 | 1) {
    const p = products.find((x) => x.id === id)!;
    const lim = limitsFor(p, live);
    setItems((prev) => {
      const old = prev.find((s) => s.productId === id);
      if (!old) return delta === 1 ? [...prev, { productId: id, quantity: lim.min, note: '' }] : prev;
      const quantity = old.quantity + delta * lim.step;
      if (quantity < lim.min) return prev.filter((s) => s.productId !== id);
      if (quantity > lim.max) return prev;
      return prev.map((s) => (s.productId === id ? { ...s, quantity } : s));
    });
  }

  // Sheet: Back closes it instead of leaving the page, and the page behind does not scroll.
  function openSheet() {
    history.pushState({ sheet: true }, '');
    document.body.classList.add('sheet-open');
    dialog.current?.showModal();
    setSheetOpen(true);
    if (PROJECT_ID && Date.now() - lastCheck.current > FRESH_MS) void refresh();
  }
  function onSheetClosed() {
    document.body.classList.remove('sheet-open');
    setSheetOpen(false);
    if (history.state?.sheet) history.back();
    opener.current?.focus();
  }
  useEffect(() => {
    const onPop = () => dialog.current?.open && dialog.current.close();
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const q = query.trim().toLowerCase();
  const visible = products.filter(
    (p) => productState(live, p) !== 'hidden' && (category === 'All' || p.category === category) && (!q || p.name.toLowerCase().includes(q)),
  );
  const closed = live !== null && !live.acceptingRequests;
  const pending = reconcile(products, items, live);
  const count = items.length;

  return (
    <section id="catalogue" className="catalogue" aria-labelledby="shop-title">
      <div className="shop-head">
        <h2 id="shop-title">Choose your cuts</h2>
        <p className="status">Rates confirmed by the shop</p>
      </div>
      {closed && (
        <p className="shop-closed" role="status">
          The shop is not taking online requests right now. Please call +91 81437 30054.
        </p>
      )}

      <div className="toolbar">
      <label className="search">
        <Search size={18} aria-hidden="true" />
        <span className="sr-only">Search the range</span>
        <input type="search" placeholder="Search the range" value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>

      <div className="categories" role="group" aria-label="Categories">
        {categories.map((c) => (
          <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)}>
            {c}
          </button>
        ))}
      </div>
      </div>

      {visible.length ? (
        <div className="product-grid">
          {visible.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              quantity={items.find((s) => s.productId === p.id)?.quantity}
              state={productState(live, p) as 'open' | 'sold_out' | 'closed'}
              limits={limitsFor(p, live)}
              onChange={change}
            />
          ))}
        </div>
      ) : (
        <p className="no-results">Nothing in the range matches “{query}”. Try another word or call the shop.</p>
      )}

      {count > 0 && (
        <div className="basket-bar">
          <ShoppingBasket size={22} aria-hidden="true" />
          <span>
            {count} {count === 1 ? 'item' : 'items'}
          </span>
          <button ref={opener} type="button" onClick={openSheet}>
            Review request
          </button>
        </div>
      )}

      <ReviewSheet
        dialogRef={dialog}
        products={products}
        items={items}
        onChange={change}
        onRemove={(id) => setItems((prev) => prev.filter((s) => s.productId !== id))}
        onNote={(id, note) => setItems((prev) => prev.map((s) => (s.productId === id ? { ...s, note } : s)))}
        onClose={onSheetClosed}
        live={{ status, pending, stale: now - checkedAt > FRESH_MS, limits: (p) => limitsFor(p, live), onApply: () => setItems(pending.items), onRecheck: () => void refresh() }}
      />
    </section>
  );
}
