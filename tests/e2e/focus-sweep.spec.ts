import {test,expect,type Page} from '@playwright/test';

// WCAG 2.2 SC 2.4.11 (Focus Not Obscured): tab through the whole home page and
// require every focus stop to be hit-testable at its centre, so the fixed dock
// and order trays never hide the focused control.
//
// Completeness: before sweeping, every visible, non-inert tabbable element is
// tagged. The sweep must reach every tag, so a control cannot drop out of the
// sequence unnoticed. A negative control covers one control with an overlay and
// requires the sweep to report exactly that control as obscured.
const TABBABLE='a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])';

async function tagTabbable(page:Page,sel:string){
  return page.evaluate((s)=>{
    let n=0;
    for(const el of document.querySelectorAll<HTMLElement>(s)){
      const st=getComputedStyle(el);
      if(!el.getClientRects().length||st.visibility==='hidden'||el.closest('[inert]'))continue;
      // Content of a closed <details> keeps its boxes in Chromium but is not tabbable; only its summary is.
      const closed=el.parentElement?.closest('details:not([open])');
      if(closed&&!(el.tagName==='SUMMARY'&&el.parentElement===closed))continue;
      el.dataset.sweep=String(n++);
    }
    return n;
  },sel);
}

async function sweep(page:Page,expected:number){
  const reached=new Set<string>(),covered:string[]=[];let wrapped=false;
  for(let i=0;i<expected+60;i++){
    await page.keyboard.press('Tab');
    const stop=await page.evaluate(()=>{
      const el=document.activeElement as HTMLElement|null;if(!el||el===document.body)return null;
      const r=el.getBoundingClientRect();
      const hit=document.elementFromPoint(Math.min(Math.max(r.left+r.width/2,1),innerWidth-1),Math.min(Math.max(r.top+r.height/2,1),innerHeight-1));
      const name=(el.getAttribute('aria-label')||el.textContent||el.tagName).trim().slice(0,40);
      return {id:el.dataset.sweep??'untagged:'+el.tagName+':'+name,name,clear:!!hit&&(hit===el||el.contains(hit)||hit.contains(el))};
    });
    if(!stop)continue;
    if(reached.has(stop.id)){wrapped=true;break;} // tab order wrapped around
    reached.add(stop.id);
    if(!stop.clear)covered.push(stop.id+':'+stop.name);
  }
  return {reached,covered,wrapped};
}

// Second pass with every <details> open, so the controls inside them are swept too.
for(const [width,height,open] of [[320,568,false],[390,844,false],[1440,900,false],[320,568,true],[390,844,true],[1440,900,true]] as const){
  test(`no focus stop is covered by fixed chrome at ${width}x${height}${open?' with details open':''}`,async({page})=>{
    await page.setViewportSize({width,height});
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    // The cut guide loads near the viewport; load it first so its controls are swept too.
    await page.locator('#atlas').scrollIntoViewIfNeeded();
    await expect(page.locator('.guide.live')).toBeVisible();
    await page.evaluate(()=>scrollTo(0,0));
    if(open)await page.evaluate(()=>document.querySelectorAll('details').forEach(d=>{d.open=true;}));
    const expected=await tagTabbable(page,TABBABLE);
    expect(expected,'page has a real tab sequence').toBeGreaterThan(20);
    const {reached,covered,wrapped}=await sweep(page,expected);
    const missed=[...Array(expected).keys()].map(String).filter(id=>!reached.has(id));
    expect(missed,'every tabbable element was reached by Tab').toEqual([]);
    expect(wrapped,'sweep ended by wrapping, not by the loop cap').toBe(true);
    expect(covered).toEqual([]);
  });
}

test('negative control: a covered control is reported as obscured',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  const expected=await tagTabbable(page,TABBABLE);
  expect(expected).toBeGreaterThan(20);
  // Cover tabbable #12 with an absolutely positioned overlay in document coordinates.
  const target=await page.evaluate(()=>{
    const el=document.querySelector<HTMLElement>('[data-sweep="12"]')!;
    const r=el.getBoundingClientRect();
    const cover=document.createElement('div');
    cover.style.cssText=`position:absolute;z-index:2147483647;left:${r.left+scrollX-4}px;top:${r.top+scrollY-4}px;width:${r.width+8}px;height:${r.height+8}px;background:#000`;
    document.body.append(cover);
    return (el.getAttribute('aria-label')||el.textContent||el.tagName).trim().slice(0,40);
  });
  const {reached,covered}=await sweep(page,expected);
  expect(reached.has('12'),'the covered control still receives focus').toBe(true);
  expect(covered,'the sweep detects the obstruction and nothing else').toEqual(['12:'+target]);
});
