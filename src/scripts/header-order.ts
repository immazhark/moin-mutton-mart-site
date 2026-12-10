// Header basket button mirrors the dock count and opens the same request sheet.
const link=document.querySelector<HTMLAnchorElement>('[data-header-order]');
const badge=link?.querySelector<HTMLElement>('[data-role=hdr-count]');
const source=document.querySelector<HTMLElement>('[data-role=dock-count]');
const dock=document.querySelector<HTMLButtonElement>('[data-action=basket-nav]');
if(link&&badge&&source&&dock){
  const sync=()=>{badge.textContent=source.textContent;badge.hidden=source.hidden;};
  new MutationObserver(sync).observe(source,{childList:true,characterData:true,subtree:true,attributes:true});
  sync();
  link.addEventListener('click',e=>{if(!dock.disabled){e.preventDefault();dock.click();}});
}
