import atlasStyles from '../styles/atlas.css?url';
// Cut atlas: near the viewport, brings the guide in from /cuts/ and makes it interactive.
// Without JavaScript, or if this fails, the section keeps its link to that page.
const root=document.querySelector<HTMLElement>('#atlas');
const setup=(root:HTMLElement,guide:HTMLElement)=>{
  const all=<T extends Element=HTMLElement>(selector:string)=>[...guide.querySelectorAll<T>(selector)];
  // One photo loads at a time, when its cut is shown.
  for(const img of all<HTMLImageElement>('.cut img')){img.dataset.src=img.getAttribute('src')!;img.removeAttribute('src');}
  for(const link of all('.cut-list a')){
    const button=document.createElement('button');
    button.type='button';button.dataset.cut=link.dataset.cut;button.setAttribute('aria-pressed','false');
    button.append(...link.childNodes);link.replaceWith(button);
  }
  const status=document.createElement('p');status.className='sr-only';status.setAttribute('role','status');
  let pinned='';
  const show=(id:string)=>{
    for(const el of all('[data-cut]'))el.classList.toggle('on',el.dataset.cut===id);
    for(const cut of all('.cut')){
      const on=cut.id==='cut-'+id;cut.classList.toggle('on',on);
      const img=cut.querySelector('img');if(on&&img&&!img.src)img.src=img.dataset.src!;
    }
  };
  const pin=(id:string)=>{
    pinned=id;show(id);
    for(const el of all('[data-cut]')){
      el.classList.toggle('pin',el.dataset.cut===id);
      if(el.localName==='button')el.setAttribute('aria-pressed',String(el.dataset.cut===id));
    }
  };
  const cutAt=(e:Event)=>(e.target as Element).closest<HTMLElement>('[data-cut]')?.dataset.cut;
  // Browsers also report a hover when the page scrolls under a resting pointer. Its position is then unchanged.
  // A tap leaves no pointer position, so its own point is kept too: Safari's engine reports the hover there.
  let last='',tapped='';
  const position=(e:Event)=>(e as PointerEvent).clientX+','+(e as PointerEvent).clientY;
  addEventListener('pointermove',e=>{last=position(e);},{passive:true});
  const picks=document.createElement('div');picks.className='picks';
  for(const area of [...all('.sheep,.cut-list'),picks]){
    area.addEventListener('click',e=>{
      const id=cutAt(e);if(!id)return;
      tapped=position(e);
      const name=guide.querySelector('#cut-'+id+' h3')!;
      pin(id);status.textContent=name.textContent+' selected';
      // The panel can be off screen: above the speciality cuts, or below the drawing on a phone.
      // A phone shows as much of the panel as fits. The name comes last, so it is always in view.
      if(innerWidth<900)name.parentElement!.scrollIntoView({block:'nearest'});
      name.scrollIntoView({block:'nearest'});
    });
    // Hover previews a cut. Leaving returns to the pinned one.
    area.addEventListener('pointerover',e=>{const id=cutAt(e);if(id&&(e as PointerEvent).pointerType==='mouse'&&![last,tapped].includes(position(e)))show(id);});
    area.addEventListener('pointerleave',()=>show(pinned));
  }
  const select=document.createElement('select'),label=document.createElement('label'),hint=document.createElement('p'),title=document.createElement('span');
  title.append(...guide.querySelector('.dishes h3')!.childNodes);select.add(new Option('Choose a dish',''));
  const dishes=all('[data-dish]');
  for(const dish of dishes)select.add(new Option(dish.dataset.dish!));
  const suggest=()=>{
    const dish=dishes.find(d=>d.dataset.dish===select.value),cuts=dish?.dataset.cuts!.split(' ')??[];
    picks.replaceChildren();
    for(const el of all('[data-cut]'))el.classList.toggle('rec',cuts.includes(el.dataset.cut!));
    // Copies of the cut buttons, then the products that are not a cut on the drawing.
    picks.append(...cuts.map(id=>guide.querySelector('.cut-list [data-cut='+id+']')!.cloneNode(true)),...[...dish?.querySelectorAll('a')??[]].map(link=>{
      const view=link.cloneNode(true) as HTMLElement;view.prepend('View ');return view;
    }));
    hint.textContent=dish?'★ Suggested for '+select.value+'. Our ideas, not fixed rules.':'We’ll mark our suggested cuts.';
    status.textContent=dish?'Suggested: '+dish.querySelector('span')!.textContent+'.':'';
  };
  select.addEventListener('change',suggest);label.append(title,select);
  guide.querySelector('.dishes')!.replaceChildren(label,hint,picks);
  guide.addEventListener('click',e=>{
    const view=(e.target as Element).closest<HTMLElement>('[data-view]');
    const detail=view&&document.querySelector<HTMLButtonElement>('#p-'+view.dataset.view+' [data-action=detail]');
    // relatedTarget names the real opener, so closing the details returns focus here.
    if(!detail||detail.disabled)return;
    const top=view.getBoundingClientRect().top;
    e.preventDefault();detail.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,relatedTarget:view}));
    // Returning focus can scroll the page, so the opener goes back to its exact place.
    const dialog=document.querySelector<HTMLDialogElement>('.cut-detail');
    if(dialog?.open)dialog.addEventListener('close',()=>scrollBy({top:view.getBoundingClientRect().top-top,behavior:'instant'}),{once:true});
  });
  // The panel follows the cut buttons, so a tap on the drawing shows its result nearby. The dishes follow the panel they lead to.
  guide.querySelector('.cut-list')!.after(guide.querySelector('.cuts')!,guide.querySelector('.dishes')!);
  guide.classList.add('live');guide.append(status);
  pin('leg');suggest();
  // The link stays, so keyboard focus on it is never lost.
  root.querySelector('.atlas-link')!.before(guide);
};
if(root){
  const load=async()=>{
    try{
      const styles=document.createElement('link');styles.rel='stylesheet';styles.href=atlasStyles;
      const styled=new Promise((resolve,reject)=>{styles.onload=resolve;styles.onerror=reject;});
      document.head.append(styles);
      const [res]=await Promise.all([fetch('/cuts/'),styled]);
      const guide=res.ok&&new DOMParser().parseFromString(await res.text(),'text/html').querySelector<HTMLElement>('[data-guide]');
      if(!guide)throw new Error('No cut guide');
      setup(root,document.importNode(guide,true));
    }catch{root.style.minHeight='0';}
  };
  // Never before the load event: the fetch must not compete with the hero and fonts.
  const io=new IntersectionObserver(entries=>{
    if(!entries.some(e=>e.isIntersecting))return;
    io.disconnect();
    if(document.readyState==='complete')void load();else addEventListener('load',()=>void load(),{once:true});
  },{rootMargin:'100% 0px'});
  io.observe(root);
}
