// Cut atlas: loads its SVG when first near the viewport, then proxies to the catalogue cards,
// so names, rates and availability always come from the same source as the rate board.
const root=document.querySelector<HTMLElement>('#atlas');
const stage=root?.querySelector<HTMLElement>('[data-role=atlas-stage]');
const pick=root?.querySelector<HTMLElement>('[data-role=atlas-pick]');
if(root&&stage&&pick){
  const card=(id:string)=>document.querySelector<HTMLElement>('.product-card[data-product="'+id+'"]');
  const set=(role:string,text:string)=>{const el=pick.querySelector<HTMLElement>('[data-role='+role+']');if(el)el.textContent=text;};
  let current='';
  const select=(zone:Element)=>{
    const id=zone.getAttribute('data-cut')??'',c=card(id);
    if(!c)return;
    current=id;
    stage.querySelectorAll('.zone').forEach(z=>z.setAttribute('aria-pressed',String(z===zone)));
    set('pick-name',c.querySelector('h3')?.textContent?.trim()??'');
    set('pick-local',c.querySelector('.local-cut-name')?.textContent?.trim()??'');
    set('pick-rate',c.querySelector('.rate')?.textContent?.trim()??'');
    pick.hidden=false;
  };
  const load=async()=>{
    try{
      const res=await fetch('/art/atlas.svg');
      if(!res.ok)return;
      const doc=new DOMParser().parseFromString(await res.text(),'image/svg+xml');
      const svg=doc.documentElement;
      if(svg.localName!=='svg')return;
      stage.replaceChildren(document.importNode(svg,true));
      root.hidden=false;
      stage.querySelectorAll('.zone').forEach(z=>z.setAttribute('aria-pressed','false'));
    }catch{/* the rate board below still works without the atlas */}
  };
  stage.addEventListener('click',e=>{const z=(e.target as Element).closest('.zone');if(z)select(z);});
  stage.addEventListener('keydown',e=>{
    if(e.key!=='Enter'&&e.key!==' ')return;
    const z=(e.target as Element).closest('.zone');
    if(z){e.preventDefault();select(z);}
  });
  pick.addEventListener('click',e=>{
    const action=(e.target as Element).closest<HTMLElement>('[data-atlas-action]')?.dataset.atlasAction;
    const c=card(current);
    if(!c||!action)return;
    c.querySelector<HTMLElement>(action==='add'?'.add':'[data-action=detail]')?.click();
  });
  // Wide screens show the atlas inside the hero; phones keep it below the rate board.
  const home=root.parentElement!,marker=document.createComment('atlas'),hero=document.querySelector<HTMLElement>('.hero .market-hero-copy');
  home.insertBefore(marker,root);
  let started=false;
  const start=()=>{if(!started){started=true;void load();}};
  const io=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){io.disconnect();start();}},{rootMargin:'400px'});
  io.observe(home);
  const wide=matchMedia('(min-width:1024px)');
  const place=()=>{
    if(wide.matches&&hero){hero.append(root);start();}
    else marker.after(root);
  };
  wide.addEventListener('change',place);
  place();
}
