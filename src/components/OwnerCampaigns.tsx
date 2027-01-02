import {useEffect,useRef,useState} from 'react';
import {Icon,SaveBar,type IconName} from './OwnerParts';
import {products} from '../data/products';
import {MAX_SPECIALS,MAX_HEADLINE,normalizeSpecials,sameSpecials,type Campaigns,type Special} from '../lib/catalogue/campaigns';
import {saveCampaigns,type CampaignIntent} from '../lib/catalogue/campaigns-firestore';
import {getActiveMembership} from '../lib/catalogue/firestore';
import {loadPublicCampaigns} from '../lib/catalogue/public-read';
import {clearCampaignRecovery,hasCampaignRecovery,readCampaignRecovery,storeCampaignRecovery} from '../lib/catalogue/campaign-recovery';
import type {FirebaseServices} from '../lib/catalogue/firebase-browser';

export type CampaignActivity='clean'|'dirty'|'busy'|'uncertain';
type Props={services:FirebaseServices;uid:string;blocked:boolean;takePreloaded:()=>Promise<Campaigns>|null;onDenied:()=>void;onActivity:(state:CampaignActivity)=>void};
type Status='loading'|'ready'|'error'|'saving'|'uncertain'|'conflict';
export default function OwnerCampaigns({services,uid,blocked,takePreloaded,onDenied,onActivity}:Props){
  const [base,setBase]=useState<Campaigns|null>(null);
  // Row identity is local UI state, never part of a published special.
  const [rows,setRows]=useState<{id:number;special:Special}[]>([]);
  const sequence=useRef(0);
  const focusAfterEdit=useRef<number|'add'|null>(null);
  const sectionRef=useRef<HTMLElement>(null);
  const addRef=useRef<HTMLButtonElement>(null);
  const draft=rows.map(row=>row.special);
  function replaceDraft(specials:readonly Special[]){
    focusAfterEdit.current=null;
    setRows(specials.map(special=>({id:++sequence.current,special})));
  }
  const [status,setStatus]=useState<Status>('loading');
  const [warning,setWarning]=useState(false);
  const [notice,setNotice]=useState('');
  const [error,setError]=useState('');
  const alive=useRef(false),busy=useRef(false),checked=useRef(false);
  const pending=useRef<{intent:CampaignIntent;createdAt:number}|null>(null);
  const errorRef=useRef<HTMLParagraphElement>(null);
  const scope={projectId:services.db.app.options.projectId??'',uid};
  const current=()=>alive.current&&services.auth.currentUser?.uid===uid;
  const dirty=!!base&&!sameSpecials(base.specials,draft);
  const activity:CampaignActivity=status==='saving'||status==='loading'&&!checked.current&&hasCampaignRecovery()?'busy':status==='uncertain'||warning?'uncertain':dirty&&status!=='loading'?'dirty':'clean';
  useEffect(()=>{onActivity(activity);},[activity,onActivity]);
  useEffect(()=>{if(error)errorRef.current?.focus();},[error]);
  useEffect(()=>{
    if(activity==='clean')return;
    const protect=(event:BeforeUnloadEvent)=>event.preventDefault();
    window.addEventListener('beforeunload',protect);
    return()=>window.removeEventListener('beforeunload',protect);
  },[activity]);
  // Specials are public, so this is the customer page's own quick read, with its eight-second limit.
  // It gives no access: the save checks membership, and so do the Rules.
  async function refresh(){
    if(busy.current||pending.current)return;
    busy.current=true;setStatus('loading');setError('');
    try{
      const latest=await (takePreloaded()?.catch(()=>loadPublicCampaigns(products))??loadPublicCampaigns(products));
      if(!current())return;
      setBase(latest);replaceDraft(latest.specials);setStatus('ready');
      if(!checked.current){
        checked.current=true;
        const recovery=readCampaignRecovery(scope,products);
        if(recovery.kind==='pending'){
          pending.current=recovery.record;replaceDraft(recovery.record.intent.specials);setStatus('uncertain');
          setError('An interrupted campaign save was recovered. Verify the same operation before making another change.');
        }else if(recovery.kind==='invalid'){
          setWarning(true);setError('A previous campaign save could not be restored. Check its audit before publishing again.');
        }
      }
    }catch{if(current()){setStatus('error');setError('The specials did not load. Check your connection, then retry.');}}
    finally{busy.current=false;}
  }
  useEffect(()=>{
    alive.current=true;void refresh();
    return()=>{alive.current=false;};
  },[services,uid]);
  const editable=!blocked&&status==='ready'&&!warning;
  useEffect(()=>{
    const target=focusAfterEdit.current;
    if(target===null)return;
    focusAfterEdit.current=null;
    if(!editable)return;
    const control=target==='add'?addRef.current:sectionRef.current?.querySelector<HTMLSelectElement>('[data-campaign-row="'+target+'"] select');
    if(control&&!control.disabled)control.focus();
  },[rows,editable]);
  function patch(index:number,change:Partial<Special>){
    if(!editable||busy.current)return;
    setRows(previous=>previous.map((row,i)=>i===index?{...row,special:{...row.special,...change}}:row));setNotice('');setError('');
  }
  function add(){
    if(!editable||busy.current||draft.length>=MAX_SPECIALS)return;
    const product=products.find(p=>!draft.some(s=>s.productId===p.id));
    if(product){
      const id=++sequence.current;
      focusAfterEdit.current=id;
      setRows(previous=>[...previous,{id,special:{productId:product.id,headline:'',enabled:false}}]);setNotice('');setError('');
    }
  }
  function remove(index:number){
    if(!editable||busy.current)return;
    if(!rows[index])return;
    focusAfterEdit.current=rows[index+1]?.id??rows[index-1]?.id??'add';
    setRows(previous=>previous.filter((_,i)=>i!==index));setNotice('');setError('');
  }
  async function save(retry=false){
    if(blocked||busy.current||!base||warning)return;
    let record=pending.current;
    if(!retry){
      if(!editable||record||!dirty)return;
      try{
        const specials=normalizeSpecials(draft,products);
        if(sameSpecials(specials,base.specials)){replaceDraft(base.specials);setNotice('No changes to publish.');return;}
        record={intent:{expectedRevision:base.revision,operationId:crypto.randomUUID(),specials},createdAt:Date.now()};
      }catch(e){setError(e instanceof Error?e.message:'Check the special fields.');return;}
      pending.current=record;
    }
    if(!record)return;
    const intent=record.intent;
    const stored=storeCampaignRecovery(scope,intent,products,record.createdAt);
    busy.current=true;setStatus('saving');setNotice('');setError('');
    let result;
    try{
      if(!await getActiveMembership(services.db,uid)){if(current())onDenied();return;}
      if(!current())return;
      result=await saveCampaigns(services.db,uid,intent,products);
    }catch{
      if(current()){setStatus('uncertain');setError('The campaign save outcome could not be verified. Verify the same operation; no duplicate save will be created. '+(stored?'Recovery is available in this tab for up to two hours.':'Keep this tab open and verify; recovery storage is unavailable or expired.'));}
      return;
    }finally{busy.current=false;}
    if(!current())return;
    pending.current=null;clearCampaignRecovery();
    if(result.kind==='conflict'){setStatus('conflict');setError('Another editor changed the specials. Your draft is preserved. Reload and review the latest revision before publishing again.');return;}
    setNotice(result.kind==='unchanged'?'No changes to publish.':'Campaign saved. Revision '+result.revision+'.');
    await refresh();
  }
  const [barIcon,barText]:[IconName,string]=status==='saving'?['edit','Publishing…']:status==='loading'?['edit','Loading…']:status==='error'?['warning','Specials not loaded']:status==='uncertain'?['warning','Save not verified']
    :status==='conflict'?['warning','Not saved: conflict']:warning?['warning','Check the previous save']:error?['error','Not saved: see message']
    :dirty?['edit','Unsaved specials']:['success',base?.revision?'Saved · revision '+base.revision:'No changes'];
  return <section ref={sectionRef} className="owner-campaigns" aria-labelledby="campaign-title">
    <div className="owner-counter-status"><h2 id="campaign-title">Daily specials</h2><p>Feature up to three cuts from the existing range. No discounts, unverified claims or rates.</p>
      <dl><div><dt>Revision</dt><dd>{base?.revision??'—'}</dd></div><div><dt>Enabled</dt><dd>{draft.filter(s=>s.enabled).length}</dd></div><div><dt>Slots</dt><dd>{draft.length}/{MAX_SPECIALS}</dd></div></dl>
    </div>
    <div role="status">{notice&&<p className="owner-success"><Icon name="success"/>{notice}</p>}</div>
    {error&&<p className="owner-error" role="alert" ref={errorRef} tabIndex={-1}><Icon name="error"/>{error}</p>}
    {warning&&<section className="owner-panel"><h3>Check the previous campaign save</h3><p>Have the previous audit verified before publishing again.</p><button className="owner-secondary" disabled={blocked||busy.current} onClick={()=>{clearCampaignRecovery();setWarning(false);setError('');}}>I have checked the campaign audit</button></section>}
    {status==='error'&&<button type="button" className="owner-secondary" disabled={blocked} onClick={()=>void refresh()}><Icon name="refresh"/>Retry</button>}
    {status==='loading'&&<p role="status">Loading the latest specials…</p>}
    {base&&<>
      <p className="owner-muted">Customers see enabled specials only when the cut is available for requests. Specials are separate from stock and rates.</p>
      {!draft.length&&<p className="owner-panel">No specials in this draft. Add a cut when you have a genuine feature to share.</p>}
      <div className="owner-grid">{rows.map(({id,special:item},index)=><fieldset className="owner-product" key={id} data-campaign-row={id} disabled={!editable}>
        <legend>Special {index+1}</legend>
        <label>Cut<select aria-label={'Cut, special '+(index+1)} value={item.productId} onChange={event=>patch(index,{productId:event.target.value})}>{products.filter(p=>p.id===item.productId||!draft.some(s=>s.productId===p.id)).map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select></label>
        <label>Headline<input aria-label={'Special '+(index+1)+' headline'} value={item.headline} maxLength={MAX_HEADLINE} onChange={event=>patch(index,{headline:event.target.value})} placeholder="Write a factual headline"/></label>
        <small className="owner-muted">{item.headline.length}/{MAX_HEADLINE} characters · plain text</small>
        <label className="owner-toggle"><input type="checkbox" aria-label={'Special '+(index+1)+' enabled'} checked={item.enabled} onChange={event=>patch(index,{enabled:event.target.checked})}/> Enabled</label>
        <button className="owner-secondary" type="button" onClick={()=>remove(index)} aria-label={'Remove special '+(index+1)}><Icon name="trash"/>Remove</button>
      </fieldset>)}</div>
      <button ref={addRef} className="owner-secondary owner-add-special" disabled={!editable||draft.length>=MAX_SPECIALS} onClick={add}><Icon name="plus"/>Add special</button>
    </>}
    <SaveBar icon={barIcon} text={barText}>
      {status!=='uncertain'&&<button type="button" className="owner-secondary owner-reload" aria-label="Reload specials" disabled={blocked||status==='loading'||status==='saving'||warning} onClick={()=>{if(!dirty||window.confirm('Discard the draft and reload the latest specials?'))void refresh();}}><Icon name="refresh"/></button>}
      <button type="button" className="owner-primary" disabled={blocked||status==='loading'||status==='saving'||warning||(status!=='uncertain'&&(!editable||!dirty))} onClick={()=>void save(status==='uncertain')}><Icon name="save"/><span>{status==='uncertain'?<>Verify<span className="sr-only"> campaign save</span></>:<>Publish<span className="sr-only"> specials</span></>}</span></button>
    </SaveBar>
  </section>;
}
