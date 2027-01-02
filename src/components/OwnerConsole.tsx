import {useEffect,useRef,useState,type ChangeEvent} from 'react';
import {GoogleAuthProvider,onAuthStateChanged,signInWithPopup,signOut,type User} from 'firebase/auth';
import {getFirebaseServices,type FirebaseServices} from '../lib/catalogue/firebase-browser';
import {getActiveMembership,getCatalogueFromServer,saveCatalogue} from '../lib/catalogue/firestore';
import {buildDraft,decodeBackup,encodeBackup,formFromCatalogue,formFromDraft,MAX_BACKUP_BYTES,visibilityOptions,availabilityOptions,type OwnerForm,type OfferForm} from '../lib/catalogue/owner-form';
import {planPublication,type SaveIntent} from '../lib/catalogue/publication';
import {customersSee,typedCustomersSee,rateUnit,reviewDraft,rupees,stockUnit,type DraftReview} from '../lib/catalogue/owner-review';
import {requiresUnconfirmedAsk,type Catalogue} from '../lib/catalogue/contract';
import type {Product} from '../lib/order/order';
import {products,categories,productSearch} from '../data/products';
import {cutMarkPaths} from '../data/cut-marks';
import {cataloguePhoto,photoPath} from '../data/product-photos';
import {clearRecovery,readRecovery,storeRecovery} from '../lib/catalogue/owner-recovery';
import {FRESH_FOR_MS} from '../lib/catalogue/freshness';
import {loadPublicCampaigns} from '../lib/catalogue/public-read';
import type {Campaigns} from '../lib/catalogue/campaigns';
import {clearCampaignRecovery,hasCampaignRecovery} from '../lib/catalogue/campaign-recovery';
import OwnerCampaigns,{type CampaignActivity} from './OwnerCampaigns';
import OwnerReview from './OwnerReview';
import {Icon,SaveBar,type IconName} from './OwnerParts';

type AuthState = {kind:'loading'}|{kind:'unconfigured'}|{kind:'error'}|{kind:'ready';services:FirebaseServices;user:User|null};
function messageForAuth(error:unknown):string{
  const code=(error as {code?:unknown}|null)?.code;
  if(code==='auth/popup-closed-by-user'||code==='auth/cancelled-popup-request')return 'Sign-in was cancelled. Try again when ready.';
  if(code==='auth/popup-blocked')return 'Your browser blocked the sign-in window. Open this page in Safari or Chrome, allow pop-ups for this site and try again.';
  if(code==='auth/unauthorized-domain')return 'Sign-in is not configured for this address. Contact the site administrator.';
  return 'Could not sign in. Check your connection and try again.';
}
export default function OwnerConsole(){
  const [auth,setAuth]=useState<AuthState>({kind:'loading'});
  const [authError,setAuthError]=useState('');
  const [signing,setSigning]=useState(false);
  const signLock=useRef(false);
  useEffect(()=>{
    try{
      const services=getFirebaseServices();
      if(!services){setAuth({kind:'unconfigured'});return;}
      return onAuthStateChanged(services.auth,user=>{if(!user){clearRecovery();clearCampaignRecovery();}setAuth({kind:'ready',services,user});setAuthError('');},()=>setAuth({kind:'error'}));
    }catch{setAuth({kind:'error'});}
  },[]);
  async function login(services:FirebaseServices){
    if(signLock.current)return;
    signLock.current=true;setSigning(true);setAuthError('');
    try{const provider=new GoogleAuthProvider();provider.setCustomParameters({prompt:'select_account'});await signInWithPopup(services.auth,provider);}
    catch(error){setAuthError(messageForAuth(error));}
    finally{signLock.current=false;setSigning(false);}
  }
  if(auth.kind==='loading')return <p role="status">Checking your session…</p>;
  if(auth.kind==='unconfigured')return <section className="owner-panel"><Icon name="shield" size={32}/><h2>Owner access is not connected</h2><p>This build has no approved Firebase configuration. No catalogue changes can be made here.</p></section>;
  if(auth.kind==='error')return <section className="owner-panel"><h2>Could not start secure access</h2><p>Refresh the page or contact the site administrator.</p><button className="owner-secondary" onClick={()=>window.location.reload()}>Refresh page</button></section>;
  if(!auth.user)return <section className="owner-panel owner-login"><Icon name="shield" size={32}/><h2>Sign in to manage the shop</h2><p>Use your authorised Google account. Signing in alone does not grant editing access.</p><button className="owner-primary" disabled={signing} onClick={()=>void login(auth.services)}>{signing?'Opening Google…':'Continue with Google'}</button>{authError&&<p role="alert" className="owner-error">{authError}</p>}<p className="owner-muted">Your session is kept for this browser tab. Sign out when using a shared device.</p></section>;
  return <OwnerEditor key={auth.user.uid} services={auth.services} user={auth.user}/>;
}
/** The photo of a cut, or its line drawing. Decorative: the name stands beside it. */
function Photo({id}:{id:string}){
  const photo=cataloguePhoto(id);
  return photo?<img className="owner-cut-mark owner-cut-photo" src={photoPath(photo,320)} width={64} height={48} alt="" loading="lazy" decoding="async"/>
    :<svg className="owner-cut-mark" viewBox="0 0 64 48" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{cutMarkPaths(id).map((d,i)=><path key={i} d={d}/>)}</svg>;
}
type LoadState='loading'|'ready'|'denied'|'error'|'refresh-required';
/** Typed rate against the live one, in the words of the customer's card. */
function RateNote({id,product,form,base}:{id:string;product:Product;form:OwnerForm;base:Catalogue}){
  const sees=typedCustomersSee(form,product),saved=base.offers[product.id].pricePaise;
  if(sees===null)return <small id={id} className="owner-sees" data-invalid="true">Not a valid rate. Type for example 850 or 850.50.</small>;
  const edited=form.offers[product.id].price!==formFromCatalogue(base).offers[product.id].price;
  return <small id={id} className="owner-sees">{edited&&<>Saved rate: {rupees(saved)}. </>}Customers {sees===customersSee(base,product)?'see':'will see'}: <b>{sees}</b></small>;
}
type SaveState='idle'|'saving'|'uncertain'|'conflict';
function OwnerEditor({services,user}:{services:FirebaseServices;user:User}){
  const [load,setLoad]=useState<LoadState>('loading');
  const [base,setBase]=useState<Catalogue|null>(null);
  const [form,setForm]=useState<OwnerForm|null>(null);
  const [saveState,setSaveState]=useState<SaveState>('idle');
  const [notice,setNotice]=useState('');
  const [error,setError]=useState('');
  const [checking,setChecking]=useState(false);
  const pending=useRef<SaveIntent|null>(null);
  const [review,setReview]=useState<{form:OwnerForm;intent:SaveIntent;changes:DraftReview}|null>(null);
  const [online,setOnline]=useState(()=>navigator.onLine);
  const saveBarRef=useRef<HTMLDivElement>(null);
  const recoveryChecked=useRef(false),pendingSince=useRef(0),recoveryStored=useRef(false);
  const [category,setCategory]=useState<(typeof categories)[number]>('All');
  const [search,setSearch]=useState('');
  const [changedOnly,setChangedOnly]=useState(false);
  const [workspace,setWorkspace]=useState<'inventory'|'campaigns'>(()=>hasCampaignRecovery()?'campaigns':'inventory');
  const [campaignActivity,setCampaignActivity]=useState<CampaignActivity>('clean');
  const [recoveryWarning,setRecoveryWarning]=useState(false);
  const scope={projectId:services.db.app.options.projectId??'',uid:user.uid};
  const alive=useRef(false), serial=useRef(0), busy=useRef(false), memberCheck=useRef(false);
  // A successful campaign retry verifies membership, not inventory freshness.
  const inventoryNeedsRecheck=useRef(false);
  // Read while the owner works on the rates, so that Campaigns opens at once. Used once, and only while it is fresh.
  const preloaded=useRef<{at:number;specials:Promise<Campaigns>}|null>(null);
  const takePreloaded=()=>{const first=preloaded.current;preloaded.current=null;return first&&Date.now()-first.at<FRESH_FOR_MS?first.specials:null;};
  const fileRef=useRef<HTMLInputElement>(null);
  const searchRef=useRef<HTMLInputElement>(null);
  const errorRef=useRef<HTMLParagraphElement>(null);
  useEffect(()=>{if(error)errorRef.current?.focus();},[error]);
  useEffect(()=>{
    const update=()=>setOnline(navigator.onLine);
    window.addEventListener('online',update);window.addEventListener('offline',update);
    return()=>{window.removeEventListener('online',update);window.removeEventListener('offline',update);};
  },[]);
  // A review is valid only for the exact draft it lists. Lost access or another save state closes it.
  useEffect(()=>{if(load!=='ready'||saveState!=='idle')setReview(null);},[load,saveState]);
  const operationBusy=saveState==='saving'||checking||load==='loading'||campaignActivity==='busy';
  const savedForm=base?formFromCatalogue(base):null;
  const dirty=!!(form&&savedForm&&JSON.stringify(form)!==JSON.stringify(savedForm));
  const changedIds=new Set(form&&savedForm?products.filter(p=>JSON.stringify(form.offers[p.id])!==JSON.stringify(savedForm.offers[p.id])).map(p=>p.id):[]);
  const matches=productSearch(search);
  const visibleProducts=products.filter(p=>(category==='All'||p.category===category)&&
    matches.has(p.id)&&(!changedOnly||changedIds.has(p.id)));
  const unresolved=saveState==='uncertain';
  const changeCount=changedIds.size+(form&&savedForm?Number(form.acceptingRequests!==savedForm.acceptingRequests)+Number(form.showPrices!==savedForm.showPrices):0);
  const [saveIcon,saveText]:[IconName,string]=saveState==='saving'?['edit','Saving…']:unresolved?['warning',online?'Save not verified':'Offline. Not verified']:saveState==='conflict'?['warning','Not saved: conflict']
    :!online?['offline',dirty?'Offline. Not saved yet':'Offline']:load!=='ready'?['warning','Editing paused']:recoveryWarning?['warning','Check the previous save']:error&&dirty?['error','Not saved: see message']
    :dirty?['edit',changeCount===1?'1 unsaved change':changeCount+' unsaved changes']:['success','Saved · revision '+base?.revision];
  const missingBasis=products.filter(p=>!p.pricingBasis&&!requiresUnconfirmedAsk(p));
  const isCurrent=()=>alive.current&&services.auth.currentUser?.uid===user.uid;
  function deny(){
    if(!isCurrent())return;
    serial.current++;pending.current=null;clearRecovery();clearCampaignRecovery();setCampaignActivity('clean');setRecoveryWarning(false);setBase(null);setForm(null);setSaveState('idle');setLoad('denied');setError('');setNotice('');
  }
  async function refresh(discard=false){
    if(busy.current||memberCheck.current)return;
    if(!discard&&pending.current)return;
    busy.current=true;const version=++serial.current;setChecking(true);setError('');
    try{
      const member=await getActiveMembership(services.db,user.uid);
      if(!isCurrent()||version!==serial.current)return;
      if(!member){deny();return;}
      const catalogue=await getCatalogueFromServer(services.db,products);
      if(!isCurrent()||version!==serial.current)return;
      inventoryNeedsRecheck.current=false;setBase(catalogue);setLoad('ready');
      preloaded.current={at:Date.now(),specials:loadPublicCampaigns(products)};
      preloaded.current.specials.catch(()=>{/* Campaigns reads again and reports. */});
      if(!recoveryChecked.current){
        recoveryChecked.current=true;
        const recovery=readRecovery(scope,products);
        if(recovery.kind==='pending'){
          setWorkspace('inventory');pending.current=recovery.record.intent;pendingSince.current=recovery.record.createdAt;recoveryStored.current=true;
          setForm(formFromDraft(recovery.record.intent.draft));setSaveState('uncertain');
          setError('An interrupted save was recovered. Verify / retry checks the exact previous operation; nothing is sent automatically.');
          return;
        }
        if(recovery.kind==='invalid'){
          setWorkspace('inventory');setRecoveryWarning(true);
          setNotice('A previous recovery record could not be restored. Check the latest catalogue and have the previous audit verified before making another save.');
        }
      }
      pending.current=null;setForm(formFromCatalogue(catalogue));setSaveState('idle');
    }catch{
      if(isCurrent()&&version===serial.current){setLoad(current=>current==='ready'||current==='refresh-required'?'refresh-required':'error');setError('Could not verify access or load the latest catalogue. Check your connection and retry.');}
    }finally{busy.current=false;if(isCurrent())setChecking(false);}
  }
  useEffect(()=>{
    alive.current=true;void refresh();
    return()=>{alive.current=false;serial.current++;busy.current=false;};
    // The editor is keyed to the authenticated UID and service instance.
  },[services,user.uid]);
  useEffect(()=>{
    async function verify(){
      // Paused drafts remain private: recheck membership on return, but
      // only the explicit revision-aware retry may resume editing.
      if(document.visibilityState!=='visible'||busy.current||memberCheck.current||(load!=='ready'&&load!=='refresh-required'))return;
      memberCheck.current=true;setChecking(true);
      try{if(!await getActiveMembership(services.db,user.uid))deny();}
      catch{if(isCurrent()&&load==='ready'){setError('Access could not be reverified. Reconnect and retry before editing or saving.');setLoad('refresh-required');}}
      finally{memberCheck.current=false;if(isCurrent())setChecking(false);}
    }
    const onVisible=()=>{void verify();};
    document.addEventListener('visibilitychange',onVisible);window.addEventListener('focus',onVisible);
    return()=>{document.removeEventListener('visibilitychange',onVisible);window.removeEventListener('focus',onVisible);};
  },[load,services,user.uid]);
  useEffect(()=>{
    if(!dirty&&!unresolved&&saveState!=='saving')return;
    const protect=(event:BeforeUnloadEvent)=>{event.preventDefault();};
    window.addEventListener('beforeunload',protect);
    return()=>window.removeEventListener('beforeunload',protect);
  },[dirty,unresolved,saveState]);
  async function reverifyCampaignAccess(){
    if(busy.current||memberCheck.current||workspace!=='campaigns'||load!=='refresh-required')return;
    memberCheck.current=true;setChecking(true);setError('');
    try{
      if(!await getActiveMembership(services.db,user.uid)){deny();return;}
      if(isCurrent()){inventoryNeedsRecheck.current=true;setLoad('ready');}
    }catch{if(isCurrent())setError('Access could not be reverified. Reconnect and retry.');}
    finally{memberCheck.current=false;if(isCurrent())setChecking(false);}
  }
  async function reverifyInventoryAccess(){
    if(busy.current||memberCheck.current||workspace!=='inventory'||load!=='refresh-required'||saveState!=='idle'||!base)return;
    busy.current=true;memberCheck.current=true;setChecking(true);setError('');
    try{
      if(!await getActiveMembership(services.db,user.uid)){deny();return;}
      if(!isCurrent())return;
      const latest=await getCatalogueFromServer(services.db,products);
      if(!isCurrent())return;
      if(latest.revision!==base.revision||latest.operationId!==base.operationId||
        JSON.stringify(formFromCatalogue(latest))!==JSON.stringify(formFromCatalogue(base))){
        setError('The catalogue changed while editing was paused. Export your draft, then reload and review the latest revision before saving.');
        return;
      }
      inventoryNeedsRecheck.current=false;setLoad('ready');setNotice('Access verified. Your inventory draft is preserved.');
    }catch{
      if(isCurrent())setError('Access or the current catalogue could not be verified. Reconnect and retry.');
    }finally{busy.current=false;memberCheck.current=false;if(isCurrent())setChecking(false);}
  }
  function patch(id:string,change:Partial<OfferForm>){
    if(busy.current||memberCheck.current||saveState!=='idle'||load!=='ready')return;
    // Reverting the last changed field can immediately hide this card under
    // Changed only. Move focus before React hides the currently active field.
    if(changedOnly&&form&&savedForm&&
      document.activeElement?.closest<HTMLElement>('[data-owner-product]')?.dataset.ownerProduct===id&&
      JSON.stringify({...form.offers[id],...change})===JSON.stringify(savedForm.offers[id])){
      searchRef.current?.focus();
    }
    setForm(previous=>previous?{...previous,offers:{...previous.offers,[id]:{...previous.offers[id],...change}}}:previous);setError('');setNotice('');
  }
  function startReview(){
    if(busy.current||memberCheck.current||!base||!form||load!=='ready'||saveState!=='idle'||pending.current||recoveryWarning)return;
    try{
      const draft=buildDraft(form,products);
      const intent={expectedRevision:base.revision,operationId:crypto.randomUUID(),draft};
      const decision=planPublication(base,intent,user.uid,null,products);
      if(decision.kind==='unchanged'){setForm(formFromCatalogue(base));setNotice('No changes to save.');return;}
      setError('');setNotice('');setReview({form,intent,changes:reviewDraft(base,draft,products)});
    }catch(e){
      setError(e instanceof Error?e.message:'Check the catalogue fields.');
      errorRef.current?.focus(); // The same message again is no state change, so the effect does not move focus.
    }
  }
  async function save(retry=false){
    if(busy.current||memberCheck.current||!base||!form||load!=='ready'&&!retry)return;
    let intent=pending.current;
    if(!retry){
      if(saveState!=='idle'||intent||recoveryWarning||review?.form!==form)return;
      intent=review.intent;
      pending.current=intent;pendingSince.current=Date.now();
      setReview(null);saveBarRef.current?.focus({preventScroll:true});
    }
    if(!intent)return;
    // Record before starting any asynchronous save; never extend the original TTL.
    recoveryStored.current=storeRecovery(scope,intent,products,pendingSince.current);
    busy.current=true;setSaveState('saving');setError('');setNotice('');
    let result;
    try{
      if(!await getActiveMembership(services.db,user.uid)){deny();return;}
      if(!isCurrent())return;
      result=await saveCatalogue(services.db,user.uid,intent,products);
    }catch{
      if(isCurrent()){setSaveState('uncertain');setError('The save outcome could not be verified. Retry this exact save to check whether it already committed. No new operation will be created. '+(recoveryStored.current?'Recovery is available in this tab for up to two hours from the first attempt.':'Recovery storage is unavailable. Keep this tab open and retry; if it closes, check the audit before making another save.'));}
      return;
    }finally{busy.current=false;}
    if(!isCurrent())return;
    pending.current=null;clearRecovery();recoveryStored.current=false;
    if(result.kind==='conflict'){setSaveState('conflict');setError('Another editor updated the catalogue. Your draft is preserved. Export it if needed, then reload the latest version and review changes before saving.');return;}
    setSaveState('idle');
    setNotice(result.kind==='unchanged'?'No changes to save.':'Saved successfully. Revision '+result.revision+'.'+(result.kind==='already_committed'?' The earlier save was already committed.':''));
    await refresh(true);
  }
  function exportDraft(){
    if(!form||!isCurrent())return;
    try{
      const json=encodeBackup(buildDraft(form,products),products);
      const url=URL.createObjectURL(new Blob([json],{type:'application/json'}));
      const link=document.createElement('a');link.href=url;link.download='moin-catalogue-private.json';link.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);setNotice('Private backup exported. Keep it somewhere safe.');
    }catch(e){setError(e instanceof Error?e.message:'Backup could not be exported.');}
  }
  async function importDraft(event:ChangeEvent<HTMLInputElement>){
    const file=event.target.files?.[0];event.target.value='';
    if(!file||busy.current||memberCheck.current||saveState!=='idle'||load!=='ready')return;
    if(dirty&&!window.confirm('Replace your unsaved draft with the backup?'))return;
    busy.current=true;setChecking(true);
    try{
      if(file.size>MAX_BACKUP_BYTES)throw Error('Backup file is too large.');
      const restored=decodeBackup(await file.text(),products);
      if(isCurrent()){setForm(formFromDraft(restored));setNotice('Backup loaded into the draft. Review all changes before saving. Nothing has been published.');setError('');}
    }catch(e){if(isCurrent())setError(e instanceof Error?e.message:'Invalid backup.');}
    finally{busy.current=false;if(isCurrent())setChecking(false);}
  }
  async function leave(){
    if(busy.current||memberCheck.current)return;
    if((dirty||unresolved||recoveryWarning||campaignActivity==='dirty'||campaignActivity==='uncertain')&&!window.confirm('Sign out and discard the local draft and recovery record? An uncertain save may already have committed. Check its audit before another save.'))return;
    busy.current=true;setChecking(true);
    try{await signOut(services.auth);clearRecovery();clearCampaignRecovery();}catch{if(isCurrent())setError('Sign-out failed. Try again.');}
    finally{busy.current=false;if(isCurrent())setChecking(false);}
  }
  const controlsDisabled=operationBusy||saveState!=='idle'||load!=='ready';
  // The list and the card edit the same draft field. Without a label of its own, the input takes the row's visible text as its name.
  const rateInput=(product:Product,note:string,label?:string)=>form&&<input aria-label={label} aria-describedby={note} aria-invalid={typedCustomersSee(form,product)===null||undefined} disabled={product.pricingBasis===null} inputMode="decimal" maxLength={10} value={form.offers[product.id].price} onFocus={e=>e.target.select()} onChange={e=>patch(product.id,{price:e.target.value})} placeholder="No rate"/>;
  const accessSwitch=(key:'acceptingRequests'|'showPrices',label:string,on:string,off:string,impact:string)=>form&&base&&<div className="owner-switch">
    <label className="owner-toggle owner-list-toggle"><input type="checkbox" aria-describedby={'owner-'+key} checked={form[key]} onChange={e=>{setForm({...form,[key]:e.target.checked});setNotice('');setError('');}}/><span>{label}</span><span className="owner-toggle-track" aria-hidden="true"></span></label>
    <div id={'owner-'+key}><p><span className="owner-state" data-state={base[key]?'listed':'unlisted'}>Live now: {base[key]?on:off}</span>{form[key]!==base[key]&&<span className="owner-state" data-state="draft">Draft: {form[key]?on:off}. Not saved.</span>}</p><p className="owner-muted">{form[key]!==base[key]&&'After the save: '}{impact}</p></div>
  </div>;
  return <section className="owner-console">
    <div className="owner-session"><div><strong>Owner session</strong><small>Signed in with Google</small></div><button className="owner-secondary" disabled={operationBusy} onClick={()=>void leave()}><Icon name="sign-out"/>Sign out</button></div>
    <div role="status">{notice&&<p className="owner-success"><Icon name="success"/>{notice}</p>}</div>
    {error&&<p ref={errorRef} tabIndex={-1} className="owner-error" role="alert"><Icon name="error"/>{error}</p>}
    {load==='loading'&&<p role="status">Checking administrator access…</p>}
    {load==='denied'&&<section className="owner-panel"><h2>Access not authorised</h2><p>This account is not an active shop administrator. Sign out and use the authorised account.</p></section>}
    {load==='error'&&<section className="owner-panel"><h2>Catalogue unavailable</h2><button className="owner-secondary" disabled={checking} onClick={()=>void refresh()}>Retry connection</button></section>}
    {form&&base&&load!=='denied'&&<div className="owner-workspace-switch" role="group" aria-label="Owner workspace">
      <button type="button" aria-pressed={workspace==='inventory'} disabled={operationBusy||campaignActivity==='uncertain'} onClick={()=>{if(workspace==='inventory')return;if(campaignActivity==='dirty'&&!window.confirm('Discard unsaved specials and return to inventory?'))return;setCampaignActivity('clean');setWorkspace('inventory');if(inventoryNeedsRecheck.current){setLoad('refresh-required');setNotice('');setError('Verify access and the current inventory revision before resuming inventory editing.');}}}><Icon name="inventory"/>Inventory</button>
      <button type="button" aria-pressed={workspace==='campaigns'} disabled={operationBusy||saveState!=='idle'||recoveryWarning||load!=='ready'||campaignActivity==='uncertain'} onClick={()=>setWorkspace('campaigns')}><Icon name="campaign"/>Campaigns</button>
    </div>}
    {workspace==='campaigns'&&load==='refresh-required'&&<section className="owner-panel"><p>Campaign editing is paused until administrator access is verified again. Your current draft is preserved.</p><button className="owner-secondary" disabled={checking} onClick={()=>void reverifyCampaignAccess()}>Retry access check</button></section>}
    {form&&base&&load!=='denied'&&workspace==='campaigns'&&<OwnerCampaigns services={services} uid={user.uid} blocked={checking||load!=='ready'} takePreloaded={takePreloaded} onDenied={deny} onActivity={setCampaignActivity}/>}
    {form&&base&&load!=='denied'&&workspace==='inventory'&&<>
      <section className="owner-counter-status" aria-label="Live in the shop now"><dl>
        <div data-on={base.acceptingRequests}><dt>Requests</dt><dd>{base.acceptingRequests?'Open':'Closed'}</dd></div>
        <div data-on={base.showPrices}><dt>Rates</dt><dd>{base.showPrices?'Shown':'Hidden'}</dd></div>
        <div><dt>Sold out</dt><dd>{products.filter(p=>{const o=base.offers[p.id];return o.enabled&&(o.availability==='sold_out'||o.stockQuantity===0);}).length}</dd></div>
      </dl><p>Live now: {products.filter(p=>base.offers[p.id].enabled).length} of {products.length} cuts listed.</p></section>
      <div className="owner-shortcuts"><a className="owner-secondary" href="#owner-rates"><Icon name="edit"/>Today's rates</a><button type="button" className="owner-secondary" onClick={()=>{const search=searchRef.current;if(search){search.focus({preventScroll:true});search.scrollIntoView({block:'center',inline:'nearest'});}}}><Icon name="search"/>Find a product</button></div>
      {missingBasis.length>0&&<p className="owner-warning">Publication is locked until the charging units are approved for {missingBasis.length} products. You can prepare and export a draft; no unconfirmed rates will be published.</p>}
      {load==='refresh-required'&&!unresolved&&<section className="owner-panel" aria-label="Inventory access paused"><p className="owner-warning">Editing is paused until access and current data are verified. Your draft is preserved. If the catalogue changed, export your draft before reloading.</p>{saveState==='idle'&&<button type="button" className="owner-secondary" disabled={operationBusy} onClick={()=>void reverifyInventoryAccess()}>Retry inventory access</button>}</section>}
      {recoveryWarning&&<section className="owner-panel" aria-label="Previous save needs review"><h2>Check the previous save</h2><p>Review the latest rates and ask the site administrator to verify the prior audit before enabling publication.</p><button className="owner-secondary" disabled={operationBusy||load!=='ready'} onClick={()=>{clearRecovery();setRecoveryWarning(false);setNotice('Previous save review acknowledged.');}}>I have checked the previous save</button></section>}
      <div className="owner-section-title"><h2>Today's counter</h2><span>{changedIds.size} of {products.length} items changed</span></div>
      <div className="owner-tools">
        <label className="owner-search">Find a product<input ref={searchRef} type="search" dir="auto" maxLength={80} value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search the range"/></label>
        <div className="owner-filters" role="group" aria-label="Product category">{categories.map(c=><button type="button" key={c} aria-pressed={category===c} onClick={()=>setCategory(c)}>{c}</button>)}</div>
        <label className="owner-toggle"><input type="checkbox" checked={changedOnly} onChange={e=>setChangedOnly(e.target.checked)}/> Changed only</label>
        <p className="owner-muted" role="status">{visibleProducts.length} of {products.length} shown. Your draft is preserved.</p>
      </div>
      {!visibleProducts.length&&<section className="owner-panel"><p>No matching products. Reset filters to see the range. Your draft is preserved.</p><button type="button" className="owner-secondary" onClick={()=>{setSearch('');setCategory('All');setChangedOnly(false);searchRef.current?.focus();}}>Reset filters</button></section>}
      <fieldset id="owner-rates" className="owner-rates" disabled={controlsDisabled} hidden={!visibleProducts.length}><legend><h3>Today's rates</h3></legend><p className="owner-muted">Type the new rates. You check all changes before they are saved.</p>
        <ul>{products.map(product=><li key={product.id} data-owner-product={product.id} data-edited={changedIds.has(product.id)||undefined} hidden={!visibleProducts.includes(product)}>
          <label><Photo id={product.id}/><span>{product.name}<small>{rateUnit(product)}</small></span>{rateInput(product,'rate-'+product.id)}</label>
          <RateNote id={'rate-'+product.id} product={product} form={form} base={base}/>
        </li>)}</ul>
      </fieldset>
      <h3 className="owner-cards-title" hidden={!visibleProducts.length}>Stock and availability</h3>
      <div className="owner-grid">{products.map(product=>{
        const o=form.offers[product.id];const unit=stockUnit(product);
        return <fieldset className="owner-product" data-owner-product={product.id} data-owner-theme={product.category} data-owner-listed={String(o.enabled)} key={product.id} hidden={!visibleProducts.includes(product)} disabled={controlsDisabled}>
          <legend className="owner-cut-legend"><Photo id={product.id}/><span>{product.name}{product.localName&&<small className="owner-local-cut">{product.localName}</small>}</span></legend>{(()=>{const sold=o.availability==='sold_out'||o.stock.trim()==='0';const st=!o.enabled?'unlisted':sold?'sold':'listed';return <span className="owner-state" data-state={st}>{st==='unlisted'?'Not listed':st==='sold'?'Sold out':'Listed'}</span>;})()}{changedIds.has(product.id)&&<span className="owner-changed">Edited</span>}
          <label className="owner-toggle owner-list-toggle"><input type="checkbox" checked={o.enabled} onChange={e=>patch(product.id,{enabled:e.target.checked})}/><span>Listed in shop</span><span className="owner-toggle-track" aria-hidden="true"></span></label>
          <details className="owner-edit">
            <summary><span className="owner-edit-values"><span className="owner-edit-rate"><small>Draft rate</small><strong>{o.price?'₹'+o.price+(product.pricingBasis?' / '+product.pricingBasis:''):'No rate'}</strong></span><span className="owner-edit-stock"><small>Draft stock</small><strong>{o.stock.trim()?o.stock+' '+unit:'Stock unknown'}</strong></span></span><span className="owner-edit-action"><span className="owner-edit-open">Edit</span><span className="owner-edit-close">Close</span><Icon name="chevron-down"/></span></summary>
            <div className="owner-fields"><div><label>Rate ({rateUnit(product)}){rateInput(product,'card-rate-'+product.id,'Rate ('+rateUnit(product)+'), '+product.name)}</label><RateNote id={'card-rate-'+product.id} product={product} form={form} base={base}/></div>
          <label>Availability<select aria-label={'Availability, '+product.name} value={o.availability} onChange={e=>patch(product.id,{availability:e.target.value as OfferForm['availability']})}>{availabilityOptions.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label></div>
          <label>Stock ({unit})<input aria-label={'Stock ('+unit+'), '+product.name} inputMode="numeric" maxLength={10} value={o.stock} onChange={e=>patch(product.id,{stock:e.target.value})} placeholder="Unknown"/></label><small className="owner-muted">Blank = unknown. Zero = none available.</small>
          {product.pricingBasis===null&&<p className="owner-muted">{product.category==='Chicken'?'Daily rate · confirm with the shop':'Charging unit unconfirmed · no numeric rate'}{(o.price!==''||o.priceVisibility!=='ask')&&<><br/><button type="button" className="owner-secondary" onClick={()=>patch(product.id,{price:'',priceVisibility:'ask'})}>{product.category==='Chicken'?'Use daily ask rate':'Clear unconfirmed rate'}</button></>}</p>}
          <details><summary>Rate visibility</summary>
            <label>Rate display<select aria-label={'Rate display, '+product.name} disabled={product.pricingBasis===null} value={o.priceVisibility} onChange={e=>patch(product.id,{priceVisibility:e.target.value as OfferForm['priceVisibility']})}>{visibilityOptions.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
          </details>
          </details>
        </fieldset>;
      })}</div>
      <section className="owner-access" aria-labelledby="owner-access-title"><h2 id="owner-access-title">Customer access</h2>
        <p className="owner-muted">These two switches change what customers can do and see. A switch changes only your draft. You confirm it in the check before the save.</p>
        <fieldset disabled={controlsDisabled} aria-labelledby="owner-access-title">
          {accessSwitch('acceptingRequests','Accept customer requests','open','closed',form.acceptingRequests?'Customers can add cuts to a basket and send you a request.':'Customers can look at the range, but they cannot send a request.')}
          {accessSwitch('showPrices','Show saved rates by default','rates shown','rates hidden',(form.showPrices?'Customers see the saved rate of each cut, except cuts set to “Ask for rate”.':'Customers are told to ask for the rate, except for cuts set to “Show rate”.')+' This changes the display only: saved rates are public data.')}
        </fieldset>
      </section>
      <section className="owner-panel owner-backup"><h2>Private backup</h2><p>Export a validated draft to your device or load a backup for review. Restoring never bypasses the normal audited save.</p><div className="owner-actions"><button className="owner-secondary" disabled={operationBusy} onClick={exportDraft}><Icon name="export"/>Export draft</button><button className="owner-secondary" disabled={controlsDisabled} onClick={()=>fileRef.current?.click()}><Icon name="upload"/>Load backup</button><input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={e=>void importDraft(e)}/></div></section>
      <SaveBar ref={saveBarRef} icon={saveIcon} text={saveText}>
        {!unresolved&&<button type="button" className="owner-secondary owner-reload" aria-label="Reload" disabled={operationBusy} onClick={()=>{if(!dirty||window.confirm('Discard this draft and load the current catalogue?'))void refresh(true);}}><Icon name="refresh"/></button>}
        <button type="button" className="owner-primary" disabled={operationBusy||saveState==='conflict'||(!unresolved&&(!dirty||missingBasis.length>0||load!=='ready'||recoveryWarning))} onClick={()=>unresolved?void save(true):startReview()}><Icon name="save"/>{unresolved?'Verify / retry':<span>Save<span className="sr-only"> changes</span></span>}</button>
      </SaveBar>
      {review?.form===form&&<OwnerReview key={review.intent.operationId} review={review.changes} busy={controlsDisabled} onSave={()=>void save()} onClose={()=>setReview(null)}/>}
    </>}
  </section>;
}
