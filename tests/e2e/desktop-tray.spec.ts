import {test,expect} from '@playwright/test';

const visible=(page:import('@playwright/test').Page)=>page.locator('.app-bottom').evaluate(el=>getComputedStyle(el).visibility==='visible');

for(const [width,height] of [[1920,1080],[1440,900],[1280,800],[1024,768]]){
  test(`desktop tray stays hidden over the hero, then appears below it at ${width}x${height}`,async({page})=>{
    await page.setViewportSize({width,height});
    await page.goto('/');
    await expect(page.locator('.catalogue')).toHaveAttribute('data-mounted','true');
    expect(await visible(page)).toBe(false);
    const quick=page.locator('.app-bottom a[data-dock=quick]');
    await expect(quick).toBeHidden();
    // A hidden tray must never take keyboard focus.
    await quick.evaluate(el=>(el as HTMLElement).focus());
    expect(await quick.evaluate(el=>el===document.activeElement)).toBe(false);
    await page.locator('#cut-range').scrollIntoViewIfNeeded();
    await page.evaluate(()=>window.scrollTo(0,document.querySelector('.market-hero')!.getBoundingClientRect().bottom+scrollY+40));
    await expect.poll(()=>visible(page)).toBe(true);
    await page.evaluate(()=>window.scrollTo(0,0));
    await expect.poll(()=>visible(page)).toBe(false);
  });
}

test('phone dock is never hidden by the hero rule',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await expect(page.locator('.catalogue')).toHaveAttribute('data-mounted','true');
  expect(await visible(page)).toBe(true);
});

test('resizing across the desktop breakpoint over the hero shows the phone dock, then hides the tray again',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/');
  await expect(page.locator('.catalogue')).toHaveAttribute('data-mounted','true');
  expect(await visible(page)).toBe(false);
  await page.setViewportSize({width:390,height:844});
  await expect.poll(()=>visible(page)).toBe(true);
  await page.setViewportSize({width:1440,height:900});
  await page.evaluate(()=>window.scrollTo(0,0));
  await expect.poll(()=>visible(page)).toBe(false);
});

// Playwright's Chromium cannot restore from the back-forward cache (disabled by default,
// and refused with a masked reason when re-enabled), so the restore event is dispatched directly.
test('a back-forward cache restore re-syncs a stale tray to the scroll position',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/');
  await expect(page.locator('.catalogue')).toHaveAttribute('data-mounted','true');
  await page.evaluate(()=>window.scrollTo(0,document.querySelector('.market-hero')!.getBoundingClientRect().bottom+scrollY+40));
  await expect.poll(()=>visible(page)).toBe(true);
  await page.evaluate(()=>{
    document.querySelector('.app-bottom')!.setAttribute('data-hero','');
    window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
  });
  await expect.poll(()=>visible(page)).toBe(true);
});

test('a saved basket keeps the review bar reachable over the hero on desktop',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/');
  await page.evaluate(()=>localStorage.setItem('moin-request-v2',JSON.stringify({version:2,startedAt:Date.now(),items:[{productId:'mutton-bone',quantity:500}]})));
  await page.reload();
  await expect(page.getByRole('button',{name:'Review request'})).toBeVisible();
});

// A busy page can deliver "over the hero" and "past the hero" in one batch; the newest entry must win.
test('hero changes delivered in one batch leave the tray visible below the hero',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.addInitScript(()=>{
    const Native=IntersectionObserver;
    window.IntersectionObserver=class extends Native{
      constructor(notify:IntersectionObserverCallback,options?:IntersectionObserverInit){
        let held:IntersectionObserverEntry[]=[];
        super((entries,observer)=>{
          if(!entries.some(e=>e.target.matches('.market-hero')))return notify(entries,observer);
          held.push(...entries);
          if(document.documentElement.dataset.hold)return;
          const batch=held;held=[];notify(batch,observer);
        },options);
      }
    };
  });
  await page.goto('/');
  await expect(page.locator('.catalogue')).toHaveAttribute('data-mounted','true');
  const to=async(y:number)=>{
    await page.evaluate(top=>window.scrollTo({top,behavior:'instant'}),y);
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(done,50)))));
  };
  await to(1500);await expect.poll(()=>visible(page)).toBe(true);
  await page.evaluate(()=>{document.documentElement.dataset.hold='1';});
  await to(0);
  await page.evaluate(()=>{delete document.documentElement.dataset.hold;});
  // The held "over the hero" entry now arrives together with this "past the hero" one.
  await to(1500);
  expect(await visible(page)).toBe(true);
});
