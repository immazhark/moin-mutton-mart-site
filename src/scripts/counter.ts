import {products,categories,productSearch,normalizeSearch} from '../data/products';
import {createCounterMotion} from './counter-motion';
import {CatalogueSession,FRESH_FOR_MS,reviewChanges,requestEstimate,type CatalogueSnapshot} from '../lib/catalogue/freshness';
import {assessQuantity,displayedRate} from '../lib/catalogue/contract';
import {loadPublicCatalogue,loadPublicCampaigns} from '../lib/catalogue/public-read';
import {eligibleSpecials,CampaignSession} from '../lib/catalogue/campaigns';
import {CopySession} from '../lib/order/copy-session';
import {minimumQuantity,formatQuantity,formatRequest,buildWhatsAppUrl,linkFits,MAX_LINE_NOTE,MAX_ORDER_NOTE,type Product,type Selection,type Fulfilment} from '../lib/order/order';
import {decodeDraft,encodeDraft,RETENTION_MS,STORAGE_KEY} from '../lib/order/storage';

const HOLD_MS=15000;
const HANDOFF_NOTICE='WhatsApp is opening in a new tab. Your request is only sent when you press send there, and the shop has not confirmed anything yet. You can keep shopping or call the shop.';
const currency=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2});
function node<T extends HTMLElement>(parent:ParentNode,selector:string):T{
  const el=parent.querySelector<T>(selector);
  if(!el)throw Error('Counter markup missing '+selector);
  return el;
}
function text(el:HTMLElement,value:string){if(el.textContent!==value)el.textContent=value;}
function show(el:HTMLElement,visible:boolean){if(el.hidden===visible)el.hidden=!visible;}
function setCardState(el:HTMLElement,key:'kind'|'selected'|'restricted',value:string){if(el.dataset[key]!==value)el.dataset[key]=value;}
function button(parent:ParentNode,action:string){return node<HTMLButtonElement>(parent,'button[data-action="'+action+'"]');}
function role<T extends HTMLElement=HTMLElement>(parent:ParentNode,name:string){return node<T>(parent,'[data-role="'+name+'"]');}
type Grant={snapshot:CatalogueSnapshot;message:string;at:number};

/** Static Astro customer surface, progressively enhanced by one small controller.
 * No customer React hydration, Firebase SDK, custom HTML parsing or unsafe innerHTML. */
export function mountCounter(root:HTMLElement){
  if(root.dataset.mounted)return;
  root.dataset.mounted='true';
  // Added after load so the manifest fetch never competes with the hero image for LCP (mobile budget).
  const attachManifest=()=>{const l=document.createElement('link');l.rel='manifest';l.href='/manifest.webmanifest';document.head.append(l);};
  // The controller can start after load fired; a load-only listener would then never run.
  if(document.readyState==='complete')attachManifest();else addEventListener('load',attachManifest,{once:true});
  // Below-first-view thumbnails start after the first frame or on the first interaction, so they never
  // compete with the hero and fonts. Native lazy loading still applies once the source is set.
  const releasePhotos=()=>{
    for(const img of root.querySelectorAll<HTMLImageElement>('img[data-src]')){
      const {src,srcset}=img.dataset;
      if(srcset){img.sizes='auto, 104px';img.srcset=srcset;} // thumbnail slot is 104 CSS px wide
      if(src)img.src=src;
      for(const k of ['src','srcset'])img.removeAttribute('data-'+k);
    }
  };
  for(const type of ['scroll','pointerdown','keydown'])addEventListener(type,releasePhotos,{once:true,passive:true});
  const afterLoad=()=>setTimeout(releasePhotos,300);
  if(document.readyState==='complete')afterLoad();else addEventListener('load',afterLoad,{once:true});
  const session=new CatalogueSession(()=>loadPublicCatalogue(products));
  const copy=new CopySession();
  const indexed=new Map(products.map(p=>[p.id,p]));
  // Resolve required card controls before registering listeners or reading the catalogue.
  const cards=new Map<string,{card:HTMLElement;add:HTMLButtonElement;rate:HTMLElement;availability:HTMLElement}>();
  for(const el of root.querySelectorAll<HTMLElement>('.product-card[data-product]')){
    const id=el.dataset.product;
    if(!id||!indexed.has(id)||cards.has(id))throw Error('Invalid counter product markup');
    cards.set(id,{card:el,add:node<HTMLButtonElement>(el,'.add'),rate:role(el,'rate'),availability:role(el,'availability')});
  }
  if(cards.size!==products.length)throw Error('Incomplete counter product markup');
  function getCardParts(id:string){
    const parts=cards.get(id);
    if(!parts)throw Error('Missing counter product '+id);
    return parts;
  }
  function getCard(id:string):HTMLElement{return getCardParts(id).card;}
  const lines=new Map<string,HTMLElement>();
  const otherOpen=new Set<string>();
  const search=role<HTMLInputElement>(root,'search');
  const grid=role(root,'grid');
  const photoRange=role<HTMLDetailsElement>(root,'photo-range');
  const photoCards=Array.from(photoRange.querySelectorAll<HTMLElement>('[data-photo-category]'),card=>{
    const link=node<HTMLAnchorElement>(card,'a');
    const path=link.getAttribute('href')??'';
    if(!/^\/art\/products\/batch-01\/[a-z-]+-800\.webp$/.test(path))throw Error('Invalid additional photo path');
    const label=normalizeSearch(Array.from(link.children,child=>child.textContent??'').join(' '));
    return {card,link,label,thumbnail:path.replace('-800.webp','-320.webp')};
  });
  function revealPhotos(){
    if(!photoRange.open||photoRange.hidden)return;
    for(const {card,link,thumbnail} of photoCards){
      if(card.hidden||link.querySelector('img'))continue;
      const image=document.createElement('img');
      image.width=320;image.height=320;image.alt='';image.loading='lazy';image.decoding='async';image.fetchPriority='low';
      image.src=thumbnail;link.prepend(image);
    }
  }
  const none=role(root,'no-results'),filterStatus=role(root,'filter-status');
  const status=role(root,'status');
  const basket=role(root,'basket');
  const opener=button(basket,'open');
  const count=role(root,'count');
  const dockCount=role(root,'dock-count');
  const appBottom=role(root,'app-bottom');
  // Desktop tray visibility: hidden while hero intersects viewport unless basket has items.
  const hero=root.querySelector<HTMLElement>('.market-hero');
  let overHero=hero?hero.getBoundingClientRect().bottom>0:false;
  const syncTray=()=>appBottom.toggleAttribute('data-hero',overHero&&!!basket.hidden);
  const dockBasket=button(root,'basket-nav');
  const shopTitle=node<HTMLElement>(root,'#shop-title');
  // The bar and the desktop header mark one place: the last section whose top has passed a line in the upper part of the screen.
  const dockItems=Array.from(document.querySelectorAll<HTMLElement>('[data-dock]'));
  const sections=([['shop','.shop-head'],['guide','#atlas'],['contact','.visit-band']] as const).flatMap(([name,selector])=>Array.from(document.querySelectorAll(selector),el=>({name,el})));
  const DOCK_LINE=.3;
  function syncDock(){
    const passed=sections.filter(({el})=>el.getBoundingClientRect().top<innerHeight*DOCK_LINE);
    const place=dialog.open?'basket':passed.at(-1)?.name??'home';
    // The bar has no item of its own for the cut guide, so there it stays on Cuts.
    for(const el of dockItems){if(el.dataset.dock===(place==='guide'&&root.contains(el)?'shop':place))el.setAttribute('aria-current',place==='basket'?'true':'location');else el.removeAttribute('aria-current');}
  }
  const detail=node<HTMLDialogElement>(root,'.cut-detail');
  let detailId:string|undefined;
  let detailSteps=1;
  let detailTrigger:HTMLElement|null=null;
  let reviewTrigger:HTMLElement|null=null;
  const dialog=node<HTMLDialogElement>(root,'dialog');
  const motion=createCounterMotion(root);
  const close=button(dialog,'close');
  const review=role(dialog,'review');
  const empty=role(dialog,'empty');
  const list=role(dialog,'lines');
  const template=role<HTMLTemplateElement>(root,'line-template');
  const cardStepperTemplate=role<HTMLTemplateElement>(root,'card-stepper-template');
  const orderNote=role<HTMLTextAreaElement>(dialog,'order-note');
  const estimateNode=role(dialog,'estimate');
  const noticeNode=role(dialog,'review-notice');
  const handoff=node<HTMLAnchorElement>(dialog,'a[data-action="handoff"]');
  const check=button(dialog,'check');
  const longLink=role(dialog,'long-link');
  const copyButton=button(dialog,'copy');
  const copyStatus=node<HTMLElement>(dialog,'.copy-status');
  const copyFallback=node<HTMLTextAreaElement>(dialog,'.copy-fallback');
  let category:(typeof categories)[number]='All';
  let items:Selection[]=[];
  let startedAt=0;
  let savedDraftPresent=false;
  let draftExpiry:number|undefined;
  let fulfilment:Fulfilment='discuss';
  let revision=0;
  let grant:Grant|null=null;
  let expiry:number|undefined;
  let checking=false;
  let notice='';
  let closing=false;
  let openEpoch=0;

  const current=()=>{const live=session.getSnapshot();return live.kind==='ready'&&!session.needsRefresh()?live.catalogue:null;};
  const known=()=>session.getLastKnownCatalogue();
  const selection=(id:string)=>items.find(s=>s.productId===id);
  const blocked=()=>{const value=known();return !!value&&reviewChanges(value,value,products,items).kind==='blocked';};
  const message=()=>items.length?formatRequest(products,items,fulfilment,orderNote.value):'';
  const canIncrease=(p:Product,q:number)=>{
    const last=known();
    const next=q===0?minimumQuantity(p):q+p.step;
    return next<=p.max&&(!last||assessQuantity(last,p,next).kind!=='blocked');
  };

  function expireDraft():boolean{
    if(!startedAt||(Date.now()>=startedAt&&Date.now()-startedAt<=RETENTION_MS))return false;
    // Expiration is local to this basket. Never erase a newer valid draft
    // written by another tab merely because this tab has reached its deadline.
    try{
      const raw=localStorage.getItem(STORAGE_KEY);
      if(raw!==null&&!decodeDraft(raw,products))localStorage.removeItem(STORAGE_KEY);
    }catch{/* Storage denial does not prevent in-memory expiry. */}
    clearBasketFromStorage();
    return true;
  }
  function scheduleDraftExpiry(){
    window.clearTimeout(draftExpiry);
    if(!startedAt)return;
    const delay=Math.max(1,RETENTION_MS-(Date.now()-startedAt)+1);
    draftExpiry=window.setTimeout(()=>{if(!expireDraft())scheduleDraftExpiry();},delay);
  }
  function persist(){
    if(!items.length){startedAt=0;savedDraftPresent=false;}
    else startedAt||=Date.now();
    try{
      if(!items.length){localStorage.removeItem(STORAGE_KEY);savedDraftPresent=false;}
      else if(Date.now()>=startedAt&&Date.now()-startedAt<=RETENTION_MS){localStorage.setItem(STORAGE_KEY,encodeDraft(items,startedAt,products));savedDraftPresent=true;}
    }catch{/* Storage denial is not an ordering failure. */}
    scheduleDraftExpiry();
  }
  function revoke(){
    grant=null;
    if(expiry!==undefined)window.clearTimeout(expiry);
    expiry=undefined;
  }
  function edited(){
    revision++;
    revoke();
    notice='';
    renderAction();
  }
  function filter(){
    const matches=productSearch(search.value);
    let visible=0;
    for(const p of products){
      const match=(category==='All'||p.category===category)&&matches.has(p.id);
      show(getCard(p.id),match);
      if(match)visible++;
    }
    for(const el of root.querySelectorAll<HTMLButtonElement>('[data-category-filter]'))el.setAttribute('aria-pressed',String(el.dataset.categoryFilter===category));
    for(const group of grid.querySelectorAll<HTMLElement>('[data-group]')){
      show(group,!!group.querySelector('.product-card:not([hidden])'));
    }
    const terms=normalizeSearch(search.value).split(' ').filter(Boolean);
    let extra=0;
    for(const {card,label} of photoCards){
      const match=(category==='All'||card.dataset.photoCategory===category)&&(!search.value.trim()||terms.length>0&&terms.every(term=>label.includes(term)));
      show(card,match);if(match)extra++;
    }
    show(photoRange,extra>0);show(grid,visible>0);show(none,visible===0&&extra===0);
    if(extra&&search.value.trim())photoRange.open=true;
    revealPhotos();
    const summary=visible+' '+(visible===1?'cut':'cuts')+' in '+(category==='All'?'All categories':category)+'.'+(search.value.trim()&&extra?' '+extra+' additional '+(extra===1?'cut':'cuts')+' to enquire about.':'');
    if(filterStatus.textContent!==summary)text(filterStatus,summary);
    text(none,'No matching cuts. Try another word, clear your search or choose All. You can also call the shop.');
  }
  const matchArea=()=>grid.hidden?photoRange.hidden?none:photoRange:grid;
  function renderStepper(stepper:HTMLElement,p:Product,q:number){
    const output=node<HTMLOutputElement>(stepper,'output'),label=formatQuantity(p,q);
    if(output.textContent!==label){
      // Set contents take their own line, so a long label never runs under the buttons.
      const split=label.indexOf(' (');
      output.textContent=split<0?label:label.slice(0,split+1);
      if(split>=0){const contents=document.createElement('small');contents.textContent=label.slice(split+1);output.append(contents);}
    }
    button(stepper,'increase').disabled=!canIncrease(p,q);
  }
  function renderCards(){
    const live=session.getSnapshot(),catalogue=current(),last=known();
    text(status,live.kind==='loading'?'Checking current availability…':live.kind==='unavailable'?'Live rates unavailable · ask the shop':!catalogue?'Rates need rechecking · ask the shop':catalogue.acceptingRequests?'Current rates and stock · subject to confirmation':'The shop is not taking requests right now');
    for(const p of products){
      const {card,add,rate:rateNode,availability:availabilityNode}=getCardParts(p.id),q=selection(p.id)?.quantity??0;
      let stepper=card.querySelector<HTMLElement>('.stepper');
      const active=document.activeElement;
      const switchToStepper=q>0&&!add.hidden&&active===add;
      const switchToAdd=q===0&&!!stepper&&stepper.contains(active);
      if(q>0&&!stepper){
        const source=cardStepperTemplate.content.firstElementChild;
        if(!(source instanceof HTMLElement))throw Error('Missing card quantity template');
        stepper=source.cloneNode(true) as HTMLElement;
        button(stepper,'decrease').setAttribute('aria-label','Reduce '+p.name);
        button(stepper,'increase').setAttribute('aria-label','Increase '+p.name);
        node(stepper,'output').setAttribute('aria-label',p.name+' quantity');
        add.after(stepper);
      }
      const next=last?assessQuantity(last,p,q===0?minimumQuantity(p):q+p.step):null;
      const rate=catalogue&&p.pricingBasis?displayedRate(catalogue,p.id):null;
      const offer=catalogue?.offers[p.id];
      const restricted=next?.kind==='blocked';
      if(rate?.kind==='visible'&&p.pricingBasis){
        text(rateNode,currency.format(rate.pricePaise/100)+' / '+p.pricingBasis);
        setCardState(rateNode,'kind','price');
      }else{
        text(rateNode,'Ask for today’s rate');
        setCardState(rateNode,'kind','ask');
      }
      text(availabilityNode,!catalogue?(restricted?'Previously restricted · check with shop':'Confirm with shop'):!catalogue.acceptingRequests?'Requests paused':!offer?.enabled?'Not listed today':offer.availability==='sold_out'||offer.stockQuantity===0?'Sold out':offer.availability==='ask'||offer.stockQuantity===null?'Confirm availability':restricted?'Quantity limit':'Available');
      show(availabilityNode,!!catalogue||!!restricted);
      setCardState(card,'selected',String(q>0));
      setCardState(card,'restricted',String(!!restricted));
      const disabled=!canIncrease(p,0);
      if(add.disabled!==disabled)add.disabled=disabled;
      show(add,q===0);
      if(stepper){
        if(q>0){
          renderStepper(stepper,p,q);
          if(switchToStepper){const inc=button(stepper,'increase');(inc.disabled?button(stepper,'decrease'):inc).focus();}
        }else{
          stepper.remove();
          if(switchToAdd){if(!add.disabled)add.focus();else search.focus();}
        }
      }
    }
    show(basket,items.length>0);
    syncTray();
    text(count,items.length+' selected '+(items.length===1?'cut':'cuts'));
    text(dockCount,String(items.length));show(dockCount,items.length>0);dockBasket.setAttribute('aria-label','Basket, '+items.length+' '+(items.length===1?'item':'items'));
    if(detail.open)renderDetail();
  }
  function renderDetail(){
    const p=detailId?indexed.get(detailId):undefined;if(!p)return;
    const card=getCard(p.id),q=selection(p.id)?.quantity??0;
    text(role(detail,'detail-title'),p.name);
    const local=role(detail,'detail-local');text(local,p.localName??'');show(local,!!p.localName);
    text(role(detail,'detail-rate'),role(card,'rate').textContent??'');
    const availability=role(card,'availability');
    text(role(detail,'detail-availability'),availability.hidden?'Confirm availability with the shop':availability.textContent??'');
    text(role(detail,'detail-unit'),(card.querySelector('.unit-hint')?.textContent??'').trim());
    text(role(detail,'detail-current'),q>0?formatQuantity(p,q)+' already selected':'');
    const addedQuantity=(n:number)=>q===0?minimumQuantity(p)+(n-1)*p.step:n*p.step;
    const fits=(n:number)=>{const next=q+addedQuantity(n),last=known();return next<=p.max&&(!last||assessQuantity(last,p,next).kind!=='blocked');};
    const options=[1,2,3,4].filter(fits);
    if(!options.includes(detailSteps))detailSteps=options.at(-1)??1;
    // Retain existing quantity controls through live catalogue updates. Replacing
    // the entire group loses keyboard focus even when eligibility is unchanged.
    const pills=role(detail,'detail-pills'),add=button(detail,'detail-add');
    const active=document.activeElement;
    const existing=new Map(Array.from(pills.querySelectorAll<HTMLButtonElement>('[data-steps]'),b=>[Number(b.dataset.steps),b]));
    const allowed=new Set(options);
    let lostFocus=false;
    for(const [n,b] of existing){
      if(!allowed.has(n)){lostFocus||=active===b;b.remove();existing.delete(n);}
    }
    options.forEach((n,index)=>{
      let b=existing.get(n);
      if(!b){
        b=document.createElement('button');b.type='button';b.className='chip';b.dataset.action='detail-steps';b.dataset.steps=String(n);
        pills.insertBefore(b,pills.children.item(index));
      }
      b.setAttribute('aria-pressed',String(n===detailSteps));
      text(b,formatQuantity(p,addedQuantity(n)));
    });
    const constraint=role(detail,'detail-constraint');
    show(role(detail,'detail-quantity-group'),options.length>0);
    text(constraint,options.length?'':q>0?'No additional quantity can be requested right now. Review your basket or call the shop.':'This cut cannot be added right now. Browse other cuts or call the shop.');
    show(constraint,!options.length);
    text(role(detail,'detail-add-label'),options.length?'Add '+formatQuantity(p,addedQuantity(detailSteps))+' to basket':'No quantity available');
    add.disabled=!options.length;
    if(detail.open&&(lostFocus||(active===add&&add.disabled))){
      (pills.querySelector<HTMLButtonElement>('[aria-pressed="true"]')??button(detail,'detail-close')).focus();
    }
  }
  function openDetail(id:string,trigger:HTMLElement){
    if(dialog.open||detail.open||!indexed.has(id))return;
    releasePhotos(); // the detail sheet reads the thumbnail source
    detailId=id;detailTrigger=trigger;detailSteps=1;
    const visual=node(getCard(id),'.cut-visual');
    const art=role(detail,'detail-art');
    // Clone the local, static decorative artwork, never arbitrary HTML or product claims.
    const artwork=Array.from(visual.children).map(el=>{
      if(el instanceof HTMLImageElement&&el.hasAttribute('data-product-photo')){
        const path=el.getAttribute('src')??'';
        if(/^\/art\/products\/batch-01\/[a-z-]+-320\.webp$/.test(path)){
          // A fresh image has no inherited responsive candidate or density state.
          const image=document.createElement('img');
          image.setAttribute('data-product-photo','');
          image.alt=el.dataset.alt??'';image.width=800;image.height=800;
          image.loading='eager';image.decoding='async';
          image.src=path.replace('-320.webp','-800.webp');
          return image;
        }
      }
      return el.cloneNode(true);
    });
    art.replaceChildren(...artwork);
    renderDetail();detail.showModal();document.body.classList.add('sheet-open');button(detail,'detail-close').focus();
  }
  detail.addEventListener('close',()=>{
    if(detail.open)return;
    const cardTrigger=detailId?node<HTMLButtonElement>(getCard(detailId),'.cut-visual'):null;
    const trigger=detailTrigger;
    detailId=undefined;detailTrigger=null;
    if(dialog.open)return;
    document.body.classList.remove('sheet-open');
    // A live special may disappear, or a filter may hide its product card.
    const visible=(el:HTMLElement|null):el is HTMLElement=>!!el?.isConnected&&el.getClientRects().length>0;
    (visible(trigger)?trigger:visible(cardTrigger)?cardTrigger:search).focus();
  });
  function newLine(p:Product){
    const source=template.content.firstElementChild;
    if(!(source instanceof HTMLElement))throw Error('Missing review line template');
    const line=source.cloneNode(true) as HTMLElement;
    line.dataset.product=p.id;
    text(node(line,'h3'),p.name+(p.localName?' ('+p.localName+')':''));
    const art=role(line,'line-art');
    const visual=node(getCard(p.id),'.cut-visual');
    art.replaceChildren(...Array.from(visual.children).filter(el=>el.matches('img,.cut-art')).map(el=>el.cloneNode(true)));
    button(line,'remove').setAttribute('aria-label','Remove '+p.name);
    button(line,'increase').setAttribute('aria-label','Increase '+p.name);
    button(line,'decrease').setAttribute('aria-label','Reduce '+p.name);
    node(line,'output').setAttribute('aria-label',p.name+' quantity');
    const note=getCard(p.id).querySelector('.image-note');
    if(note)node(line,'h3').after(note.cloneNode(true));
    const cuts=role(line,'cuts');
    if(p.cuts?.length){
      cuts.setAttribute('aria-label','Cut for '+p.name);
      for(const value of [...p.cuts,'Other']){
        const chip=document.createElement('button');
        chip.type='button';chip.className='chip';chip.dataset.action=value==='Other'?'other':'cut';chip.dataset.cut=value;text(chip,value);cuts.append(chip);
      }
      text(role(line,'cut-label'),'Other preference');
      show(cuts,true);
    }
    lines.set(p.id,line);list.append(line);
    return line;
  }
  function renderLines(){
    const active=document.activeElement;
    let lostFocus=false;
    for(const [id,line] of lines){
      if(!selection(id)){lostFocus||=line.contains(active);line.remove();lines.delete(id);otherOpen.delete(id);}
    }
    show(empty,items.length===0);show(review,items.length>0);
    const catalogue=current(),last=known();
    for(const s of items){
      const p=indexed.get(s.productId);
      if(!p)throw Error('Invalid selection product');
      const line=lines.get(p.id)??newLine(p);
      renderStepper(node(line,'.stepper'),p,s.quantity);
      const rate=catalogue&&p.pricingBasis?displayedRate(catalogue,p.id):null;
      const rateNode=role(line,'line-rate');
      show(rateNode,rate?.kind==='visible');
      if(rate?.kind==='visible')text(rateNode,currency.format(rate.pricePaise/100)+' / '+p.pricingBasis);
      const assessment=last?assessQuantity(last,p,s.quantity):null;
      const restriction=role(line,'line-restriction');
      show(restriction,assessment?.kind==='blocked');
      if(assessment?.kind==='blocked')text(restriction,!catalogue?'Previously restricted. Check again, reduce or remove this item, or call the shop.':assessment.reason==='insufficient_stock'?'Requested quantity exceeds current stock. Reduce or remove this item.':'Not currently requestable. Check again, remove this item or contact the shop.');
      const showOther=!p.cuts?.length||otherOpen.has(p.id)||(s.note!==''&&!p.cuts.includes(s.note));
      show(role(line,'cut-field'),showOther);
      const input=role<HTMLInputElement>(line,'cut-input');
      if(input.value!==s.note)input.value=s.note;
      text(role(line,'cut-summary'),s.note?'Edit note: '+s.note:'Add cut/preparation note');
      for(const chip of line.querySelectorAll<HTMLButtonElement>('[data-cut]'))chip.setAttribute('aria-pressed',String(chip.dataset.action==='other'?showOther:s.note===chip.dataset.cut));
    }
    if(lostFocus&&dialog.open)(items.length?button(list,'remove'):button(empty,'browse')).focus();
    for(const el of dialog.querySelectorAll<HTMLButtonElement>('[data-fulfil]'))el.setAttribute('aria-pressed',String(el.dataset.fulfil===fulfilment));
  }
  function renderCopy(){
    const restricted=blocked(),state=copy.getSnapshot();
    copyButton.disabled=state.busy||restricted;
    text(role(copyButton,'copy-label'),state.busy?'Copying…':'Copy request');
    text(copyStatus,state.busy?'Copy in progress. If you edit the request, copy it again when ready.':restricted?'':state.result==='done'?'Copied. Paste it into your chat with the shop.':state.result==='failed'?'Copy is unavailable here. Select the text below instead.':'');
    const fallback=!restricted&&state.result==='failed';
    show(copyFallback,fallback);
    copyFallback.value=fallback?message():'';
  }
  function renderAction(){
    const active=document.activeElement,restricted=blocked(),live=session.getSnapshot();
    const valid=grant&&grant.snapshot===live&&!restricted&&Date.now()-grant.at>=0&&Date.now()-grant.at<=HOLD_MS?grant:null;
    const link=!!valid&&linkFits(valid.message);
    const oversized=!!valid&&!link;
    if(link&&valid){
      handoff.href=buildWhatsAppUrl(valid.message);
      text(role(handoff,'handoff-label'),live.kind==='ready'?'Open WhatsApp to send request':'Continue with unpriced enquiry');
    }else handoff.removeAttribute('href');
    show(handoff,link);show(longLink,oversized);show(check,!valid);
    const stage=role(dialog,'review-state');
    const stageContainer=stage.parentElement;
    const handedOff=notice===HANDOFF_NOTICE;
    if(stageContainer)stageContainer.dataset.stage=handedOff?'handoff':link?'ready':checking?'checking':'review';
    text(stage,handedOff?'Continue in WhatsApp':link?'Ready to enquire':checking?'Checking your selection…':'Review your selection');
    check.setAttribute('aria-disabled',String(checking));
    text(role(check,'check-label'),checking?'Checking latest information…':'Check rates and availability');
    const transferFocus=dialog.open&&[handoff,longLink,check].some(el=>el===active&&el.hidden);
    const estimate=requestEstimate(current(),products,items);
    show(estimateNode,estimate.kind==='complete'&&!restricted);
    if(estimate.kind==='complete')text(estimateNode,'Estimated total: '+currency.format(estimate.totalPaise/100));
    if(handedOff)noticeNode.dataset.kind='handoff';else delete noticeNode.dataset.kind;
    show(noticeNode,!!notice);text(noticeNode,notice);
    copy.setMessage(restricted?'':message());
    renderCopy();
    // A newly visible rate/notice can push the replacement below the viewport
    // at enlarged text sizes. Transfer focus only after those layout changes.
    if(transferFocus){
      const replacement=link?handoff:oversized?longLink:check;
      replacement.focus({preventScroll:true});
      replacement.scrollIntoView({block:'nearest',inline:'nearest'});
    }
  }
  const specialsBox=role(root,'specials'),specialsList=role(root,'specials-list');
  const campaignSession=new CampaignSession(()=>loadPublicCampaigns(products));
  let specialsKey='',campaignExpiry:number|undefined;
  /** Owner specials follow the live catalogue's minimum-request eligibility. */
  function renderSpecials(){
    const catalogue=current();
    const shown=eligibleSpecials(campaignSession.current(),catalogue,products);
    const key=shown.map(s=>s.productId+'\n'+s.headline).join('\n\n');
    if(key===specialsKey)return;
    specialsKey=key;
    const focused=document.activeElement;
    const focusedId=focused instanceof HTMLButtonElement&&specialsList.contains(focused)?focused.dataset.product:undefined;
    const existing=new Map(Array.from(specialsList.querySelectorAll<HTMLButtonElement>('button[data-product]'),open=>[open.dataset.product,open]));
    const next=shown.map(s=>{
      let open=existing.get(s.productId);
      let item=open?.parentElement;
      if(!open||!item){
        item=document.createElement('li');open=document.createElement('button');
        open.type='button';open.dataset.action='detail';open.dataset.product=s.productId;
        open.append(document.createElement('strong'),document.createElement('span'));item.append(open);
      }
      text(node(open,'strong'),indexed.get(s.productId)?.name??'');
      text(node(open,'span'),s.headline);
      return item;
    });
    for(const item of Array.from(specialsList.children))if(!next.includes(item as HTMLElement))item.remove();
    next.forEach((item,i)=>{if(specialsList.children.item(i)!==item)specialsList.insertBefore(item,specialsList.children.item(i));});
    show(specialsBox,shown.length>0);
    if(focusedId&&document.activeElement!==focused){
      const replacement=Array.from(specialsList.querySelectorAll<HTMLButtonElement>('button[data-product]')).find(el=>el.dataset.product===focusedId);
      const cut=node<HTMLButtonElement>(getCard(focusedId),'.cut-visual');
      const usable=(el:HTMLButtonElement|undefined)=>!!el&&!el.disabled&&el.getClientRects().length>0;
      (replacement&&usable(replacement)?replacement:usable(cut)?cut:search).focus();
    }
  }
  function refreshCampaigns(){
    if(!campaignSession.needsRefresh())return;
    window.clearTimeout(campaignExpiry);
    const pending=campaignSession.refresh();renderSpecials();
    void pending.then(()=>{
      window.clearTimeout(campaignExpiry);
      renderSpecials();
      if(campaignSession.current().length)campaignExpiry=window.setTimeout(renderSpecials,FRESH_FOR_MS);
    });
  }
  function render(){renderCards();renderLines();renderAction();renderSpecials();}
  function forgetOrderDetails(){orderNote.value='';fulfilment='discuss';otherOpen.clear();}
  function clearBasketFromStorage(){
    savedDraftPresent=false;
    if(!items.length)return;
    items=[];startedAt=0;window.clearTimeout(draftExpiry);forgetOrderDetails();edited();render();
    if(dialog.open)button(empty,'browse').focus();
  }
  function change(id:string,delta:-1|1){
    const p=indexed.get(id);if(!p)return;
    const before=selection(id),q=before?before.quantity+delta*p.step:delta>0?minimumQuantity(p):0;
    if(q>p.max||delta>0&&!canIncrease(p,before?.quantity??0))return;
    if(q<minimumQuantity(p))items=items.filter(s=>s.productId!==id);
    else if(before)before.quantity=q;
    else items.push({productId:id,quantity:q,note:''});
    if(!items.length)forgetOrderDetails();
    persist();edited();render();
    if(!dialog.open&&delta>0)motion.added(getCard(id),basket);
  }
  function remove(id:string){
    items=items.filter(s=>s.productId!==id);if(!items.length)forgetOrderDetails();persist();edited();render();
  }
  function begin(trigger:HTMLElement){
    if(dialog.open||detail.open||closing)return;
    reviewTrigger=trigger;
    revoke();notice='';
    render();dialog.showModal();close.focus();document.body.classList.add('sheet-open');openEpoch++;
    try{if(!history.state?.moinReview)history.pushState({...history.state,moinReview:true},'');}catch{/* Native close remains usable. */}
    syncDock();
  }
  function requestClose(){
    if(!dialog.open||closing)return;
    openEpoch++;revoke();notice='';renderAction();
    if(history.state?.moinReview){closing=true;history.back();}
    else dialog.close();
  }
  function syncHistory(){
    if(detail.open)detail.close();
    closing=false;
    if(history.state?.moinReview&&items.length){
      if(!dialog.open){revoke();notice='';render();dialog.showModal();close.focus();openEpoch++;}
      document.body.classList.add('sheet-open');
    }else{
      if(dialog.open){openEpoch++;revoke();notice='';renderAction();dialog.close();}
      document.body.classList.remove('sheet-open');
      if(history.state?.moinReview){const {moinReview:_marker,...state}=history.state;history.replaceState(state,'');}
    }
  }
  async function checkLatest(){
    if(expireDraft()||checking||!items.length)return;
    const previous=current(),rev=revision,epoch=openEpoch;
    checking=true;revoke();notice='';renderAction();
    try{
      const next=await session.refresh();
      if(expireDraft()||revision!==rev||openEpoch!==epoch||!dialog.open)return;
      if(next.kind!=='ready'){
        if(blocked())notice='Previously restricted selections could not be rechecked. Change or remove the affected items, retry, or call the shop.';
        else{grant={snapshot:next,message:message(),at:Date.now()};notice='Live rates and availability could not be checked. You can send an unpriced enquiry and ask the shop to confirm.';}
      }else{
        const decision=reviewChanges(previous,next.catalogue,products,items);
        if(decision.kind==='blocked')notice='Some selections are not currently requestable. Change or remove the affected items before continuing.';
        else if(decision.kind==='review')notice='Please review the current rates and availability for: '+decision.changes.map(id=>indexed.get(id)?.name??id).join(', ')+'. Check again when ready.';
        else{grant={snapshot:next,message:formatRequest(products,items,fulfilment,orderNote.value,requestEstimate(next.catalogue,products,items)),at:Date.now()};notice='Current information checked. Final availability, weight and total are confirmed by the shop.';}
      }
      if(grant){const accepted=grant;expiry=window.setTimeout(()=>{if(grant===accepted){revoke();renderAction();}},HOLD_MS);}
    }catch{
      if(revision===rev&&openEpoch===epoch)notice='Could not verify this request. Try again or call the shop.';
    }finally{checking=false;renderAction();}
  }

  root.addEventListener('click',event=>{
    const el=event.target instanceof Element?event.target.closest<HTMLElement>('button,a[data-action]'):null;
    if(!el){
      // A tap on the name opens the details, as the photo button does.
      const card=event.target instanceof Element?event.target.closest('.product-heading')?.closest('.product-card'):null;
      if(card)button(card,'detail').click();
      return;
    }
    if(!root.contains(el))return;
    if(expireDraft()){event.preventDefault();return;}
    const filterValue=el.dataset.categoryFilter;
    if(filterValue&&categories.includes(filterValue as typeof category)){const changed=category!==filterValue;category=filterValue as typeof category;filter();if(changed)motion.categories();
      // While a phone search has text, its matches stand above the categories.
      if(matchArea().getBoundingClientRect().top<el.getBoundingClientRect().top)matchArea().scrollIntoView({block:'start'});
      return;}
    const mode=el.dataset.fulfil;
    if(mode==='pickup'||mode==='delivery'||mode==='discuss'){fulfilment=mode;edited();renderLines();return;}
    const id=el.closest<HTMLElement>('[data-product]')?.dataset.product;
    switch(el.dataset.action){
      case 'increase':if(id)change(id,1);break;
      case 'decrease':if(id)change(id,-1);break;
      case 'remove':if(id)remove(id);break;
      // relatedTarget names the real opener (the header basket), so focus returns there.
      case 'open':case 'basket-nav':begin(event.relatedTarget instanceof HTMLElement?event.relatedTarget:el);break;
      case 'browse':reviewTrigger=shopTitle;requestClose();break;
      case 'detail':if(id)openDetail(id,event.relatedTarget instanceof HTMLElement?event.relatedTarget:el);break;
      case 'detail-close':detail.close();break;
      case 'detail-steps':{const n=Number(el.dataset.steps);if(n>=1&&n<=4){detailSteps=n;renderDetail();detail.querySelector<HTMLElement>('[data-steps="'+n+'"]')?.focus();}break;}
      case 'detail-add':if(detailId){const p=indexed.get(detailId);if(p&&canIncrease(p,selection(p.id)?.quantity??0)){const selectedId=p.id,n=detailSteps;detail.close();for(let i=0;i<n;i++)change(selectedId,1);}}break;
      case 'close':requestClose();break;
      case 'check':void checkLatest();break;
      case 'copy':if(!blocked())void copy.copy(value=>navigator.clipboard.writeText(value));break;
      case 'handoff':
        if(!grant||grant.snapshot!==session.getSnapshot()||blocked()||Date.now()-grant.at>HOLD_MS||Date.now()<grant.at){event.preventDefault();void checkLatest();}
        else{notice=HANDOFF_NOTICE;renderAction();}
        break;
      case 'cut':if(id){const s=selection(id);if(s&&el.dataset.cut!==undefined){s.note=s.note===el.dataset.cut?'':el.dataset.cut;edited();renderLines();}}break;
      case 'other':if(id){otherOpen.add(id);renderLines();const line=lines.get(id);if(line){role<HTMLDetailsElement>(line,'cut-field').open=true;role<HTMLInputElement>(line,'cut-input').focus();}}break;
    }
  });
  // A footer link must not point at a category that a filter has hidden.
  document.addEventListener('click',event=>{
    if(event.target instanceof Element&&event.target.closest('a[href^="#cut-group-"]')){category='All';search.value='';filter();}
  });
  search.addEventListener('input',filter);
  // Enter dismisses the phone keyboard and shows the results, which sit below the hero.
  search.addEventListener('keydown',event=>{
    if(event.key!=='Enter'||event.isComposing)return;
    search.blur();matchArea().scrollIntoView({block:'start'});
  });
  photoRange.addEventListener('toggle',revealPhotos);
  dialog.addEventListener('input',event=>{
    if(expireDraft())return;
    const target=event.target;
    if(target===orderNote){orderNote.value=orderNote.value.slice(0,MAX_ORDER_NOTE);edited();}
    else if(target instanceof HTMLInputElement&&target.dataset.role==='cut-input'){
      const id=target.closest<HTMLElement>('[data-product]')?.dataset.product;
      const s=id?selection(id):undefined;
      if(s){s.note=target.value.slice(0,MAX_LINE_NOTE);edited();renderLines();}
    }
  });
  dialog.addEventListener('cancel',event=>{event.preventDefault();requestClose();});
  dialog.addEventListener('close',()=>{
    if(dialog.open)return;
    document.body.classList.remove('sheet-open');openEpoch++;revoke();notice='';renderAction();
    const trigger=reviewTrigger;
    reviewTrigger=null;
    const usable=(el:HTMLElement|null)=>!!el?.isConnected&&!el.matches(':disabled')&&el.getClientRects().length>0&&getComputedStyle(el).visibility==='visible';
    syncDock();
    (usable(trigger)?trigger:usable(opener)?opener:usable(dockBasket)?dockBasket:shopTitle)?.focus({preventScroll:true});
    // Browser history restores the old scroll position on close, so the jump to the cuts waits for it.
    if(trigger===shopTitle)requestAnimationFrame(()=>root.querySelector('#cut-range')?.scrollIntoView());
  });
  window.addEventListener('popstate',syncHistory);
  window.addEventListener('storage',event=>{if((event.key===STORAGE_KEY||event.key===null)&&event.newValue===null){try{if(event.storageArea===localStorage)clearBasketFromStorage();}catch{/* Storage disabled. */}}});
  function resumeCounter(){
    if(document.visibilityState!=='visible')return;
    if(!expireDraft()){
      // A suspended document can miss a storage event. Only a basket known
      // to have been saved can infer deletion from an absent key; a memory-only
      // basket must survive quota errors or denied storage access.
      if(savedDraftPresent){
        try{if(localStorage.getItem(STORAGE_KEY)===null)clearBasketFromStorage();}catch{/* Storage unavailable. */}
      }
      scheduleDraftExpiry();
    }
    if(session.needsRefresh())void session.refresh();
    refreshCampaigns();
  }
  document.addEventListener('visibilitychange',resumeCounter);
  window.addEventListener('pagehide',event=>{
    if(!event.persisted)return;
    // A suspended page must not retain a handoff grant or accept the outcome
    // of a checkout check started before suspension.
    openEpoch++;revoke();notice='';
  });
  window.addEventListener('pageshow',event=>{
    if(!event.persisted)return;
    if(hero)overHero=hero.getBoundingClientRect().bottom>0;syncTray();
    renderAction();resumeCounter();
  });
  // Expire the displayed information locally. No timed Firestore reads: a
  // visible but idle tab must not advertise an expired rate or estimate.
  let catalogueExpiry:number|undefined;
  function scheduleCatalogueExpiry(){
    window.clearTimeout(catalogueExpiry);
    const snapshot=session.getSnapshot();
    if(snapshot.kind!=='ready'||session.needsRefresh())return;
    const delay=Math.max(1,FRESH_FOR_MS-(Date.now()-snapshot.fetchedAt));
    catalogueExpiry=window.setTimeout(()=>{
      if(session.getSnapshot()!==snapshot)return;
      if(!session.needsRefresh()){scheduleCatalogueExpiry();return;}
      revoke();notice='';render();
    },delay);
  }
  session.subscribe(()=>{if(grant&&grant.snapshot!==session.getSnapshot())revoke();scheduleCatalogueExpiry();render();});
  window.addEventListener('pagehide',event=>{if(!event.persisted){window.clearTimeout(catalogueExpiry);window.clearTimeout(draftExpiry);}});
  copy.subscribe(renderCopy);
  try{const draft=decodeDraft(localStorage.getItem(STORAGE_KEY),products);if(draft){items=draft.items;startedAt=draft.startedAt;savedDraftPresent=true;}else localStorage.removeItem(STORAGE_KEY);}catch{/* Memory-only. */}
  // refresh() publishes loading synchronously to the subscribed render. Avoid
  // rendering that same initial snapshot a second time before it is published.
  scheduleDraftExpiry();filter();void session.refresh();syncHistory();refreshCampaigns();
  window.addEventListener('online',()=>{if(session.needsRefresh())void session.refresh();refreshCampaigns();});
  if('ResizeObserver' in window){
    const header=document.querySelector('.site-header'),height=(el:Element)=>Math.ceil(el.getBoundingClientRect().height)+'px',style=document.documentElement.style;
    const observer=new ResizeObserver(()=>{style.setProperty('--app-bottom-height',height(appBottom));if(header)style.setProperty('--header-h',height(header));});
    observer.observe(appBottom);if(header)observer.observe(header);
    window.addEventListener('pagehide',event=>{if(!event.persisted)observer.disconnect();});}
  if('IntersectionObserver' in window){
    // Only a section that enters or leaves the upper part of the screen can change the active item.
    const places=new IntersectionObserver(syncDock,{rootMargin:`0px 0px -${(1-DOCK_LINE)*100}% 0px`});
    for(const el of document.querySelectorAll('.market-hero,.shop-promises,.shop-head,#atlas,.visit-band,.order-guide,.site-footer'))places.observe(el);
  }
  // The header link names a search, so it goes to the field itself.
  document.querySelector('.hdr-search')?.addEventListener('click',event=>{event.preventDefault();search.focus();});
  if(hero&&'IntersectionObserver' in window){const seen=new IntersectionObserver(entries=>{overHero=entries.at(-1)!.isIntersecting;syncTray();});seen.observe(hero);window.addEventListener('pagehide',event=>{if(!event.persisted)seen.disconnect();});}
}
