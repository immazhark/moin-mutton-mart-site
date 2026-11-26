import { doc, getDocFromServer } from 'firebase/firestore';
import { useEffect, useMemo, useRef, useState } from 'react';
import { products } from '../data/products';
import { exportBackup, parseBackup } from '../lib/catalogue/backup';
import { countChanges, draftProblems, paiseToRupees, rebase, rupeesToPaise } from '../lib/catalogue/draft';
import { loadCatalogue, saveCatalogue, type Loaded } from '../lib/catalogue/save';
import type { Availability, Catalogue, Offer, PriceMode } from '../lib/catalogue/schema';
import { getApp, getDb, isConfigured } from '../lib/firebase';

type Phase = 'loading' | 'signed-out' | 'denied' | 'ready' | 'error';
type User = { uid: string; email: string | null };

const AVAILABILITY: { value: Availability; label: string }[] = [
  { value: 'available', label: 'Available' },
  { value: 'sold_out', label: 'Sold out' },
  { value: 'ask', label: 'Ask the shop' },
];
const PRICE_MODES: { value: PriceMode; label: string }[] = [
  { value: 'inherit', label: 'Follow the shop setting' },
  { value: 'show', label: 'Always show the rate' },
  { value: 'ask', label: 'Always “ask for today’s rate”' },
];
const unitName = (u: string) => (u === 'g' ? 'grams' : u === 'set' ? 'sets' : 'pieces');
const names = (ids: string[]) => ids.map((id) => products.find((p) => p.id === id)?.name ?? id).join(', ');

/** Integer field that keeps what is typed and reports only valid whole numbers (or empty = null when allowed). */
function NumField({ label, value, nullable, onValid, onBad }: { label: string; value: number | null; nullable?: boolean; onValid: (v: number | null) => void; onBad: (bad: boolean) => void }) {
  const [text, setText] = useState(value === null ? '' : String(value));
  const [bad, setBad] = useState(false);
  useEffect(() => { setText(value === null ? '' : String(value)); setBad(false); }, [value]);
  return (
    <label className="field">
      <span>{label}</span>
      <input
        inputMode="numeric" value={text} aria-invalid={bad}
        onChange={(e) => {
          const t = e.target.value;
          setText(t);
          const ok = t.trim() === '' ? Boolean(nullable) : /^\d{1,7}$/.test(t.trim());
          setBad(!ok);
          onBad(!ok);
          if (ok) onValid(t.trim() === '' ? null : Number(t));
        }}
      />
    </label>
  );
}

export default function AdminApp() {
  const [phase, setPhase] = useState<Phase>(isConfigured ? 'loading' : 'error');
  const [user, setUser] = useState<User | null>(null);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [draft, setDraft] = useState<Catalogue | null>(null);
  const [message, setMessage] = useState<{ kind: 'ok' | 'warn' | 'bad'; text: string } | null>(isConfigured ? null : { kind: 'warn', text: 'The owner editor is not connected to a database yet.' });
  const [saving, setSaving] = useState(false);
  const [rateText, setRateText] = useState<Record<string, string>>({});
  const [badFields, setBadFields] = useState<Set<string>>(new Set());
  const pendingOp = useRef<{ id: string; json: string } | null>(null);
  const draftRef = useRef<Catalogue | null>(null);
  draftRef.current = draft;

  const changes = loaded && draft ? countChanges(loaded.catalogue, draft) : 0;
  const problems = useMemo(() => (draft ? draftProblems(products, draft) : []), [draft]);

  // Unsaved edits survive a sign-out/in; leaving the page warns.
  useEffect(() => {
    if (!changes) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [changes]);

  async function enter(u: User) {
    try {
      const db = getDb();
      const member = await getDocFromServer(doc(db, 'admins', u.uid));
      if (!member.exists() || member.data().active !== true) return setPhase('denied');
      const l = await loadCatalogue(db, products);
      setLoaded(l);
      setDraft((d) => d ?? l.catalogue);
      setRateText({});
      setPhase('ready');
    } catch {
      setMessage({ kind: 'bad', text: 'Could not load the shop data. Check your connection and try again.' });
      setPhase('error');
    }
  }

  useEffect(() => {
    if (!isConfigured) return;
    let off = () => {};
    (async () => {
      const A = await import('firebase/auth');
      const auth = A.getAuth(getApp());
      await A.getRedirectResult(auth).catch(() => {});
      off = A.onAuthStateChanged(auth, (u) => {
        if (!u) { setUser(null); setPhase('signed-out'); return; }
        const me = { uid: u.uid, email: u.email };
        setUser(me);
        void enter(me);
      });
    })();
    return () => off();
  }, []);

  async function signIn() {
    const A = await import('firebase/auth');
    const auth = A.getAuth(getApp());
    const provider = new A.GoogleAuthProvider();
    setMessage(null);
    try {
      await A.signInWithPopup(auth, provider);
    } catch (e) {
      const code = (e as { code?: string }).code;
      // Phone browsers often block or lose popups: fall back to a full-page redirect.
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') return void A.signInWithRedirect(auth, provider);
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') setMessage({ kind: 'bad', text: 'Sign-in did not complete. Please try again.' });
    }
  }
  async function signOut() {
    const A = await import('firebase/auth');
    await A.signOut(A.getAuth(getApp()));
  }

  function setOffer(id: string, patch: Partial<Offer>) {
    setDraft((d) => (d ? { ...d, offers: { ...d.offers, [id]: { ...d.offers[id], ...patch } } } : d));
  }
  const flag = (key: string) => (bad: boolean) => setBadFields((s) => { const n = new Set(s); bad ? n.add(key) : n.delete(key); return n; });
  function onRate(id: string, text: string) {
    setRateText((r) => ({ ...r, [id]: text }));
    const paise = rupeesToPaise(text);
    flag(`${id}.rate`)(paise === undefined);
    if (paise !== undefined) setOffer(id, { pricePaise: paise });
  }

  async function reload(keepDraft = false) {
    const l = await loadCatalogue(getDb(), products);
    setLoaded(l);
    if (!keepDraft) { setDraft(l.catalogue); setRateText({}); }
    return l;
  }

  async function save() {
    if (!loaded || !draft || !user) return;
    setSaving(true);
    setMessage(null);
    const json = JSON.stringify(draft);
    // Retrying the same draft reuses the operation id, so a save that already landed is never applied twice.
    const id = pendingOp.current?.json === json ? pendingOp.current.id : crypto.randomUUID();
    pendingOp.current = { id, json };
    const r = await saveCatalogue(getDb(), user.uid, products, loaded, draft, id);
    try {
      if (r.kind === 'saved') {
        pendingOp.current = null;
        await reload();
        setMessage({ kind: 'ok', text: `Saved. Version ${r.revision} is now live for customers.` });
      } else if (r.kind === 'conflict') {
        const fresh = await reload(true);
        const merged = rebase(loaded.catalogue, fresh.catalogue, draft);
        setDraft(merged.draft);
        setMessage({
          kind: 'warn',
          text: `The shop data changed since you opened it${merged.remote.length ? ` (${names(merged.remote)})` : ''}. Nothing was overwritten. Your edits are kept${merged.overlap.length ? `; please check ${names(merged.overlap)}, changed in both places` : ''}. Review, then save again.`,
        });
      } else if (r.reason === 'permission') {
        setMessage({ kind: 'bad', text: 'Your sign-in or access has ended. Nothing was saved. Sign in again; your edits are kept on screen.' });
      } else if (r.reason === 'unknown-outcome') {
        setMessage({ kind: 'bad', text: 'Could not confirm whether the save went through. Use “Reload shop data” to check before saving again.' });
      } else if (r.reason === 'invalid') {
        setMessage({ kind: 'bad', text: 'Some values are not valid, so nothing was saved. Check the highlighted fields.' });
      } else {
        setMessage({ kind: 'bad', text: 'Could not reach the server. Nothing was saved. You can press Save again; it will not be applied twice.' });
      }
    } catch {
      setMessage({ kind: 'bad', text: 'Could not reload the shop data. Check your connection.' });
    } finally {
      setSaving(false);
    }
  }

  function download() {
    if (!loaded) return;
    const url = URL.createObjectURL(new Blob([exportBackup(loaded.catalogue)], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `moin-catalogue-backup-${new Date().toISOString().slice(0, 10)}.json` });
    a.click();
    URL.revokeObjectURL(url);
  }
  async function restore(file: File | undefined) {
    if (!file || !loaded) return;
    const r = parseBackup(await file.text(), products, loaded.catalogue);
    if ('error' in r) return setMessage({ kind: 'bad', text: r.error });
    setDraft(r.draft);
    setRateText({});
    setMessage({ kind: 'warn', text: 'Backup loaded into the editor. Nothing is live until you review it and press Save.' });
  }

  if (phase === 'loading') return <p role="status">Checking sign-in…</p>;
  if (phase === 'signed-out')
    return (
      <>
        <p>Sign in with the Google account approved for this shop.</p>
        <button type="button" className="btn-primary" onClick={signIn}>Sign in with Google</button>
        {message && <p role="alert" className="admin-msg" data-kind={message.kind}>{message.text}</p>}
      </>
    );
  if (phase === 'denied')
    return (
      <>
        <p role="alert">This Google account ({user?.email}) is not approved to manage the shop.</p>
        <button type="button" className="btn-secondary" onClick={signOut}>Sign out</button>
      </>
    );
  if (phase === 'error' || !loaded || !draft)
    return (
      <>
        {message && <p role="alert" className="admin-msg" data-kind={message.kind}>{message.text}</p>}
        {user && <button type="button" className="btn-secondary" onClick={signOut}>Sign out</button>}
      </>
    );

  return (
    <div className="admin">
      <p className="admin-who">Signed in as {user?.email} · <button type="button" className="link-btn" onClick={signOut}>Sign out</button></p>
      {message && <p role="alert" className="admin-msg" data-kind={message.kind}>{message.text}</p>}

      <fieldset className="admin-shop">
        <legend>Whole shop</legend>
        <label className="admin-check">
          <input type="checkbox" checked={draft.acceptingRequests} onChange={(e) => setDraft({ ...draft, acceptingRequests: e.target.checked })} />
          Taking online requests
        </label>
        <label className="admin-check">
          <input type="checkbox" checked={draft.priceDisplay === 'show'} onChange={(e) => setDraft({ ...draft, priceDisplay: e.target.checked ? 'show' : 'ask' })} />
          Show rates to customers (off = “Ask for today’s rate”; saved rates are kept)
        </label>
      </fieldset>

      <ul className="admin-rows">
        {products.map((p) => {
          const o = draft.offers[p.id];
          const changed = JSON.stringify(o) !== JSON.stringify(loaded.catalogue.offers[p.id]);
          return (
            <li key={p.id} className="admin-row" data-changed={changed}>
              <h3>{p.name}</h3>
              <label className="admin-check">
                <input type="checkbox" checked={o.enabled} onChange={(e) => setOffer(p.id, { enabled: e.target.checked })} />
                Show on the website
              </label>
              <label className="field">
                <span>Availability</span>
                <select value={o.availability} onChange={(e) => setOffer(p.id, { availability: e.target.value as Availability })}>
                  {AVAILABILITY.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
                </select>
              </label>
              <label className="field">
                <span>Rate in ₹{p.pricingBasis ? ` per ${p.pricingBasis}` : ' (charging basis not confirmed, so it stays hidden)'}</span>
                <input
                  inputMode="decimal" aria-invalid={badFields.has(`${p.id}.rate`)}
                  value={rateText[p.id] ?? paiseToRupees(o.pricePaise)} onChange={(e) => onRate(p.id, e.target.value)}
                  placeholder="Not set"
                />
              </label>
              <details>
                <summary>More options</summary>
                <label className="field">
                  <span>Rate display for this item</span>
                  <select value={o.priceMode} onChange={(e) => setOffer(p.id, { priceMode: e.target.value as PriceMode })}>
                    {PRICE_MODES.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                  </select>
                </label>
                <NumField label={`Stock in ${unitName(p.unit)} (empty = not tracked)`} value={o.stockQty} nullable onValid={(v) => setOffer(p.id, { stockQty: v })} onBad={flag(`${p.id}.stock`)} />
                <NumField label={`Smallest request (${unitName(p.unit)})`} value={o.minQty} onValid={(v) => setOffer(p.id, { minQty: v! })} onBad={flag(`${p.id}.min`)} />
                <NumField label={`Step (${unitName(p.unit)})`} value={o.stepQty} onValid={(v) => setOffer(p.id, { stepQty: v! })} onBad={flag(`${p.id}.step`)} />
                <NumField label={`Largest request (${unitName(p.unit)})`} value={o.maxQty} onValid={(v) => setOffer(p.id, { maxQty: v! })} onBad={flag(`${p.id}.max`)} />
              </details>
            </li>
          );
        })}
      </ul>

      <section className="admin-backup">
        <h2>Backup</h2>
        <p>Download the live shop data as a private file, or load one back. Loading only fills the editor; nothing changes until you Save.</p>
        <div className="fallbacks">
          <button type="button" className="btn-secondary" onClick={download}>Download backup</button>
          <label className="btn-secondary">
            Load a backup
            <input type="file" accept="application/json,.json" className="sr-only" onChange={(e) => { void restore(e.target.files?.[0]); e.target.value = ''; }} />
          </label>
          <button type="button" className="btn-secondary" onClick={() => void reload().then(() => setMessage(null))}>Reload shop data</button>
        </div>
      </section>

      <div className="admin-savebar">
        <span aria-live="polite">{changes ? `${changes} unsaved ${changes === 1 ? 'change' : 'changes'}` : 'No changes'}</span>
        <button type="button" className="btn-secondary" disabled={!changes || saving} onClick={() => { setDraft(loaded.catalogue); setRateText({}); setBadFields(new Set()); }}>Discard</button>
        <button type="button" className="btn-primary" disabled={!changes || saving || badFields.size > 0 || problems.length > 0} onClick={save}>
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </div>
  );
}
