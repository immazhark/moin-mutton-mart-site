// Header basket button mirrors the dock count and opens the same request sheet.
const link=document.querySelector<HTMLAnchorElement>('[data-header-order]');
const badge=link?.querySelector<HTMLElement>('[data-role=hdr-count]');
const source=document.querySelector<HTMLElement>('[data-role=dock-count]');
const dock=document.querySelector<HTMLButtonElement>('[data-action=basket-nav]');
if(link&&badge&&source&&dock){
  const sync=()=>{
    const n=source.textContent;badge.textContent=n;badge.hidden=source.hidden;
    // aria-label replaces the badge text, so the name carries the count.
    link.setAttribute('aria-label',source.hidden?'Your request':`Your request, ${n} ${n==='1'?'item':'items'}`);
  };
  new MutationObserver(sync).observe(source,{childList:true,characterData:true,subtree:true,attributes:true});
  sync();
  link.addEventListener('click',e=>{
    // Before the counter is ready the link still leads to the cuts.
    if(!document.querySelector('#catalogue[data-mounted]'))return;
    e.preventDefault();dock.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,relatedTarget:link}));
  });
}
