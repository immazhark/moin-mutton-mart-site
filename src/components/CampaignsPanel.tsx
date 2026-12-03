import {useEffect,useRef,useState} from 'react';
import {Save,Sparkles} from 'lucide-react';
import type {FirebaseServices} from '../lib/catalogue/firebase-browser';
import {getCampaignsFromServer,saveCampaigns,type CampaignIntent} from '../lib/catalogue/campaigns-firestore';
import {MAX_HEADLINE,MAX_SPECIALS,normalizeSpecials,sameSpecials,type Campaigns,type Special} from '../lib/catalogue/campaigns';
import {products} from '../data/products';

/** Owner editor for "Today's special". Plain text only; saved in one audited transaction. */
export default function CampaignsPanel({services,uid,disabled}:{services:FirebaseServices;uid:string;disabled:boolean}){
  const [base,setBase]=useState<Campaigns|null>(null);
  const [rows,setRows]=useState<Special[]>([]);
  const [msg,setMsg]=useState('');
  const [err,setErr]=useState('');
  const [busy,setBusy]=useState(false);
  const pending=useRef<CampaignIntent|null>(null);
  async function load(){
    setErr('');
    try{const c=await getCampaignsFromServer(services.db,products);setBase(c);setRows(c.specials);}
    catch{setErr('Could not load specials. Check your connection and retry.');}
  }
  useEffect(()=>{void load();},[services]);
  const dirty=!!base&&!sameSpecials(base.specials,rows);
  const edit=(i:number,change:Partial<Special>)=>{if(pending.current||busy)return;setRows(r=>r.map((s,j)=>j===i?{...s,...change}:s));setMsg('');setErr('');};
  const free=products.filter(p=>!rows.some(r=>r.productId===p.id));
  async function save(){
    if(busy||!base)return;
    let intent=pending.current;
    if(!intent){
      try{intent={expectedRevision:base.revision,operationId:crypto.randomUUID(),specials:normalizeSpecials(rows.map(r=>({productId:r.productId,headline:r.headline.trim(),enabled:r.enabled})),products)};}
      catch{setErr('Each special needs a cut and a short plain headline (1–'+MAX_HEADLINE+' characters, no % or ₹).');return;}
      pending.current=intent;
    }
    setBusy(true);setErr('');setMsg('');
    try{
      const r=await saveCampaigns(services.db,uid,intent,products);
      pending.current=null;
      if(r.kind==='conflict'){setErr('Specials were changed elsewhere. Reloaded the latest; review and save again.');await load();return;}
      setMsg(r.kind==='unchanged'?'No changes to save.':'Specials saved. Revision '+r.revision+'.');await load();
    }catch{setErr('The save could not be verified. Press save again to check the same operation; no duplicate is created.');}
    finally{setBusy(false);}
  }
  return <section className="owner-panel owner-specials" aria-label="Today's special"><h2><Sparkles size={18}/> Today's special</h2>
    <p className="owner-muted">Up to {MAX_SPECIALS} short plain headlines on the storefront. No prices or discounts. A special shows only while its cut is listed and in stock.</p>
    {msg&&<p className="owner-success" role="status">{msg}</p>}{err&&<p className="owner-error" role="alert">{err}</p>}
    {!base&&!err&&<p role="status">Loading specials…</p>}
    {base&&<fieldset disabled={disabled||busy} className="owner-fields">
      {rows.map((s,i)=><div key={s.productId}><label>Cut<select value={s.productId} onChange={e=>edit(i,{productId:e.target.value})}>{products.filter(p=>p.id===s.productId||free.includes(p)).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label>Headline<input value={s.headline} maxLength={MAX_HEADLINE} onChange={e=>edit(i,{headline:e.target.value})}/></label>
        <label className="owner-toggle"><input type="checkbox" checked={s.enabled} onChange={e=>edit(i,{enabled:e.target.checked})}/> Show on storefront</label>
        <button type="button" className="owner-secondary" onClick={()=>{if(!pending.current){setRows(r=>r.filter((_,j)=>j!==i));setMsg('');}}}>Remove</button></div>)}
      {rows.length<MAX_SPECIALS&&free.length>0&&<button type="button" className="owner-secondary" onClick={()=>{if(!pending.current)setRows(r=>[...r,{productId:free[0].id,headline:'',enabled:true}]);}}>Add a special</button>}
      <button type="button" className="owner-primary" disabled={!dirty&&!pending.current} onClick={()=>void save()}><Save size={17}/>{busy?'Saving…':pending.current?'Verify / retry':'Save specials'}</button>
    </fieldset>}
  </section>;
}
