import {test,expect} from '@playwright/test';

const visible=(page:import('@playwright/test').Page)=>page.locator('.app-bottom').evaluate(el=>getComputedStyle(el).visibility==='visible');

for(const [width,height] of [[1920,1080],[1440,900],[1280,800],[1024,768]]){
  test(`desktop empty basket uses available space and remains reachable at ${width}x${height}`,async({page})=>{
    await page.setViewportSize({width,height});
    await page.goto('/');
    await expect(page.locator('.catalogue')).toHaveAttribute('data-mounted','true');
    expect(await visible(page)).toBe(false);
    const basket=page.locator('.app-bottom button[data-dock=basket]');
    await expect(basket).toBeHidden();
    // A hidden tray must never take keyboard focus.
    await basket.evaluate(el=>(el as HTMLElement).focus());
    expect(await basket.evaluate(el=>el===document.activeElement)).toBe(false);
    await page.locator('#cut-range').scrollIntoViewIfNeeded();
    await page.evaluate(()=>window.scrollTo(0,document.querySelector('.market-hero')!.getBoundingClientRect().bottom+scrollY+40));
    await expect.poll(()=>visible(page)).toBe(width>=1816);
    // At ordinary desktop widths the sticky header replaces the redundant empty strip.
    await expect(page.locator("[data-header-order]")).toBeVisible();
    if(width<1816){
      await expect(page.locator(".app-bottom")).toBeHidden();
      await page.locator("[data-header-order]").click();
      await expect(page.getByText("Your basket is empty")).toBeVisible();
      await page.keyboard.press("Escape");
    }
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
  await page.setViewportSize({width:1920,height:1080});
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
  await page.setViewportSize({width:1920,height:1080});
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

// The tray may cover the page only as a full-width bar. A narrower tray must sit beside the content.
for(const width of [651,720,900,1024,1180,1348,1440,1600,1815,1816,1920]){
  test(`the tray never half-covers the page at ${width}px`,async({page})=>{
    await page.setViewportSize({width,height:900});
    await page.goto('/');
    await page.evaluate(()=>localStorage.setItem('moin-request-v2',JSON.stringify({version:2,startedAt:Date.now(),items:[{productId:'mutton-bone',quantity:500},{productId:'boneless',quantity:500}]})));
    await page.reload();
    await expect(page.getByRole('button',{name:'Review request'})).toBeVisible();
    await page.getByRole('searchbox',{name:'Search the range'}).fill('chicken');
    await page.locator('#atlas').scrollIntoViewIfNeeded();
    await expect(page.locator('.guide.live')).toBeVisible();
    const blocked=await page.evaluate(async()=>{
      const tray=document.querySelector('.app-bottom')!,header=document.querySelector('.site-header')!,problems:string[]=[];
      const controls=[...document.querySelectorAll<HTMLElement>('.product-card .add,.photo-range a,.photo-range summary,#atlas :is(button,select,a),.quantity-guide summary')];
      const last=document.querySelector('.quantity-guide')!.getBoundingClientRect().bottom+scrollY;
      for(let top=document.querySelector('.categories')!.getBoundingClientRect().top+scrollY;top<last;top+=130){
        scrollTo({top,behavior:'instant'});
        await new Promise(done=>requestAnimationFrame(done));
        const bar=tray.getBoundingClientRect(),full=bar.left<=0&&bar.right>=document.documentElement.clientWidth;
        for(const control of controls){
          const box=control.getBoundingClientRect(),x=box.left+box.width/2,y=box.top+box.height/2;
          if(!box.width||getComputedStyle(control).visibility==='hidden'||box.top<header.getBoundingClientRect().bottom||box.bottom>innerHeight)continue; // the header stays on screen
          const overlaps=box.right>bar.left&&box.left<bar.right&&box.bottom>bar.top&&box.top<bar.bottom;
          // Above the bar, or beside the floating tray, a pointer must reach the control.
          if(overlaps?!full:!control.contains(document.elementFromPoint(x,y)))problems.push(Math.round(top)+': '+(control.textContent||control.getAttribute('aria-label'))!.trim());
        }
      }
      return problems;
    });
    expect(blocked).toEqual([]);
    // The audit case: a real click on the guide's action with a basket open.
    await page.locator('#atlas .cut.on .cut-action').click();
    await expect(page.getByRole('dialog',{name:'Mutton leg piece'})).toBeVisible();
  });
}

test('the end of the page clears the desktop bar',async({page})=>{
  await page.setViewportSize({width:1348,height:900});
  await page.goto('/');
  await expect(page.locator('.catalogue')).toHaveAttribute('data-mounted','true');
  await page.getByRole('button',{name:'Add Mutton with bone',exact:true}).click();
  await expect.poll(()=>page.evaluate(()=>{
    scrollTo({top:document.body.scrollHeight,behavior:'instant'});
    return document.querySelector('.site-footer > p:last-child')!.getBoundingClientRect().bottom<=document.querySelector('.app-bottom')!.getBoundingClientRect().top;
  })).toBe(true);
});

