import {test,expect} from '@playwright/test';

// WCAG 2.2 SC 2.4.11 (Focus Not Obscured): tab through the whole home page and
// require every focus stop to be hit-testable at its centre, so the fixed dock
// and order trays never hide the focused control.
for(const [width,height] of [[320,568],[390,844],[1440,900]]){
  test(`no focus stop is covered by fixed chrome at ${width}x${height}`,async({page})=>{
    await page.setViewportSize({width,height});
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const seen=new Set<string>();const covered:string[]=[];
    for(let i=0;i<160;i++){
      await page.keyboard.press('Tab');
      const stop=await page.evaluate(()=>{
        const el=document.activeElement;if(!el||el===document.body)return null;
        const r=el.getBoundingClientRect();
        const hit=document.elementFromPoint(Math.min(Math.max(r.left+r.width/2,1),innerWidth-1),Math.min(Math.max(r.top+r.height/2,1),innerHeight-1));
        const name=(el.getAttribute('aria-label')||el.textContent||el.tagName).trim().slice(0,40);
        return {key:el.tagName+':'+name+':'+Math.round(r.top+scrollY),clear:!!hit&&(hit===el||el.contains(hit)||hit.contains(el))};
      });
      if(!stop)continue;
      if(seen.has(stop.key))break; // tab order wrapped around
      seen.add(stop.key);
      if(!stop.clear)covered.push(stop.key);
    }
    expect(seen.size,'tab sweep reached the page').toBeGreaterThan(20);
    expect(covered).toEqual([]);
  });
}
