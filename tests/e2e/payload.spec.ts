import {test,expect} from '@playwright/test';
import {measureCounter} from '../support/payload';
test('cold public preview meets static payload budget without loading owner SDK',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await expect(page.getByText('Live rates unavailable · ask the shop')).toBeVisible();
  await page.waitForLoadState('networkidle');
  await measureCounter(page);
});

// Each route loads its own styles, not the entire merchandise and checkout cascade.
test('utility and owner routes omit storefront CSS and keep local external styles',async({page})=>{
  // Positive control: the same detector must recognize the actual storefront bundle.
  const storefrontSelector=/\.product-card\b|\.market-hero\b|\.basket-bar\b/;
  await page.goto('/');
  const homeLinks=await page.locator('link[rel="stylesheet"]').evaluateAll(nodes=>nodes.map(n=>(n as HTMLLinkElement).href));
  const homeStyles=await Promise.all(homeLinks.map(async href=>(await page.request.get(href)).text()));
  expect(homeStyles.some(css=>storefrontSelector.test(css))).toBe(true);
  for(const [path,budget] of [['/privacy/',12000],['/404.html',12000],['/admin/',30000]] as const){
    await page.goto(path);
    const links=await page.locator('link[rel="stylesheet"]').evaluateAll(nodes=>nodes.map(n=>(n as HTMLLinkElement).href));
    expect(links.length,path).toBeGreaterThan(0);
    let bytes=0;
    for(const href of new Set(links)){
      expect(new URL(href).origin).toBe(new URL(page.url()).origin);
      const response=await page.request.get(href);
      expect(response.ok()).toBe(true);
      const body=await response.body();bytes+=body.byteLength;
      expect(body.toString(),path).not.toMatch(storefrontSelector);
    }
    expect(bytes,path).toBeLessThanOrEqual(budget);
    console.log('ROUTE_CSS '+JSON.stringify({path,bytes,stylesheets:links.length}));
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  }
});

test('cold storefront prioritizes the hero over secondary photography',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  const hero=page.locator('.market-hero img');
  await expect(hero).toHaveAttribute('fetchpriority','high');
  await expect(hero).toHaveAttribute('loading','eager');
  await expect(hero).toHaveAttribute('decoding','sync');
  const logo=page.locator('.brand img');
  await expect(logo).toHaveAttribute('fetchpriority','low');
  for(const photo of await page.locator('.cut-visual img, .market-banner img').all()){
    await expect(photo).toHaveAttribute('loading','lazy');
    await expect(photo).toHaveAttribute('fetchpriority','low');
  }
  const meal=page.locator('.market-banner img');
  await expect(meal).toHaveAttribute('srcset',/\b240w\b/);
  await expect(meal).toHaveAttribute('sizes',/px/);
});

// HTTP delivery should discover the same approved hero as the HTML, not fetch it twice.
test('root response preloads the approved hero without duplicate image requests',async({page,request})=>{
  await page.setViewportSize({width:390,height:844});
  const imagePath='/art/approved-hero.webp';
  const requests:string[]=[];
  page.on('request',req=>{if(new URL(req.url()).pathname===imagePath)requests.push(req.url());});
  const response=await page.goto('/');
  expect(response?.headers()['link']).toContain('<'+imagePath+'>; rel=preload; as=image');
  await expect(page.locator('head link[rel="preload"][as="image"]')).toHaveAttribute('href',imagePath);
  await expect.poll(()=>page.locator('.market-hero img').evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0)).toBe(true);
  await page.waitForLoadState('networkidle');
  expect(requests).toHaveLength(1);
  for(const path of ['/privacy/','/admin/','/404.html'])expect((await request.get(path)).headers()['link']).toBeUndefined();
});

test('root response preloads only the emitted blocking stylesheet without duplicate requests',async({page,request})=>{
  const requests:string[]=[];
  page.on('request',req=>{if(req.resourceType()==='stylesheet')requests.push(new URL(req.url()).pathname);});
  const response=await page.goto('/');
  const html=await response!.text();
  const initial=await page.evaluate(markup=>Array.from(new DOMParser().parseFromString(markup,'text/html').querySelectorAll<HTMLLinkElement>('head link[rel="stylesheet"]'),el=>el.getAttribute('href')!),html);
  expect(initial.length).toBeGreaterThan(0);
  const header=response!.headers()['link'];
  const hints=[...header.matchAll(/<([^>]+)>;\s*rel=preload;\s*as=style/g)].map(m=>m[1]);
  expect(hints).toEqual(initial);
  await expect(page.getByRole('button',{name:'Add Mutton with bone',exact:true})).toBeEnabled();
  await page.waitForLoadState('networkidle');
  for(const path of initial){
    expect(path).toMatch(/^\/_astro\/[A-Za-z0-9_.-]+\.css$/);
    expect(requests.filter(url=>url===path)).toHaveLength(1);
    expect((await request.get(path)).ok()).toBe(true);
  }
  const later=await page.locator('link[rel="stylesheet"]').evaluateAll(nodes=>nodes.map(n=>new URL((n as HTMLLinkElement).href).pathname));
  expect(later.length).toBeGreaterThan(initial.length);
  expect(later.filter(path=>!initial.includes(path)).every(path=>!header.includes(path))).toBe(true);
  for(const path of ['/privacy/','/admin/','/404.html'])expect((await request.get(path)).headers()['link']).toBeUndefined();
});

// Hidden dialog styling must not block the initial HTML's rendering stylesheet.
test('dialog-only styles are deferred but ready before shopping controls enable',async({page})=>{
  const response=await page.goto('/');
  const html=await response!.text();
  const initial=await page.evaluate(markup=>Array.from(new DOMParser().parseFromString(markup,'text/html').querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'),el=>el.getAttribute('href')!),html);
  expect(initial.length).toBeGreaterThan(0);
  const styles=await Promise.all(initial.map(async href=>(await page.request.get(href)).text()));
  expect(styles.join('\n')).not.toMatch(/body\.sheet-open\s*\{/);
  const initialCss=styles.join('\n');
  expect(initialCss).not.toMatch(/\.basket-bar\s*button\b|\.today-specials\s*button\b|\.app-dock\s+a\b/);
  expect(initialCss).toMatch(/\.app-bottom\s*\{\s*display:\s*none/);
  // Verified 32,078B after hero pruning; preserve the next category cascade reduction.
  expect(Buffer.byteLength(initialCss)).toBeLessThanOrEqual(31000);
  const add=page.getByRole('button',{name:'Add Mutton with bone',exact:true});
  await expect(add).toBeEnabled();
  await add.click();await page.getByRole('button',{name:'Review request'}).click();
  const dialog=page.getByRole('dialog',{name:'Your request'});
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCSS('background-color','rgb(255, 244, 225)');
  await expect(page.locator('body')).toHaveCSS('overflow','hidden');
  await dialog.getByRole('button',{name:'Close',exact:true}).click();
  await expect(dialog).not.toBeVisible();
});

test('failed shopping module leaves truthful static availability and direct WhatsApp contact',async({page})=>{
  const blocked:string[]=[];
  await page.route('**/_astro/*.js',route=>{
    blocked.push(route.request().url());
    return route.abort();
  });
  await page.goto('/');
  expect(blocked.length).toBeGreaterThan(0);
  await expect(page.locator('[data-role="status"]')).toHaveText('Live rates not checked · ask the shop');
  await expect(page.getByRole('button',{name:'Add Mutton with bone',exact:true})).toBeDisabled();
  const direct=page.getByRole('link',{name:'Message the shop on WhatsApp',exact:true});
  await expect(direct).toBeVisible();
  await expect(direct).toHaveAttribute('href',/wa\.me\/918143730054$/);
  await expect(page.getByRole('link',{name:'Call',exact:true})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Choose your cuts'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});

test('unavailable dialog stylesheet leaves a truthful direct-contact fallback',async({page})=>{
  await page.route('**/*.css',async route=>{
    const response=await route.fetch();
    if(/body\.sheet-open\s*\{/.test(await response.text()))await route.abort();
    else await route.fulfill({response});
  });
  await page.goto('/');
  await expect(page.getByRole('status').filter({hasText:'Shopping controls unavailable'})).toBeVisible();
  await expect(page.getByRole('button',{name:'Add Mutton with bone',exact:true})).toBeDisabled();
  await expect(page.getByRole('link',{name:'Call',exact:true})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Choose your cuts'})).toBeVisible();
  await expect(page.getByRole('navigation',{name:'Shop navigation',includeHidden:true})).toBeHidden();
  await expect(page.getByRole('link',{name:'Ask on WhatsApp',exact:true})).toBeVisible();
});

// A network stall is distinct from an explicit CSS error. The fallback must
// remain usable without waiting for the browser's connection timeout.
test('stalled dialog stylesheet offers direct contact after a bounded wait',async({page})=>{
  await page.clock.install();
  let release:()=>void=()=>{};
  const stalled=new Promise<void>(resolve=>{release=resolve;});
  let requested=false;
  await page.route('**/*.css',async route=>{
    const response=await route.fetch();
    if(/body\.sheet-open\s*\{/.test(await response.text())){requested=true;await stalled;await route.fulfill({response}).catch(()=>{});}
    else await route.fulfill({response});
  });
  try{
    await page.goto('/',{waitUntil:'domcontentloaded'});
    await expect.poll(()=>requested).toBe(true);
    await page.clock.fastForward(8100);
    await expect(page.getByRole('status').filter({hasText:'Shopping controls unavailable'})).toBeVisible();
    const direct=page.getByRole('link',{name:'Ask on WhatsApp',exact:true});
    await expect(direct).toBeVisible();
    expect(new URL((await direct.getAttribute('href'))!).pathname).toBe('/918143730054');
    await expect(page.getByRole('button',{name:'Add Mutton with bone',exact:true})).toBeDisabled();
    release();
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('button',{name:'Add Mutton with bone',exact:true})).toBeDisabled();
  }finally{release();}
});

test('offscreen informational sections retain anchor navigation and readable content',async({page,browser})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  const banner=page.locator('.market-banner');
  const visit=page.locator('.visit:not(.order-guide)');
  if(await page.evaluate(()=>CSS.supports('content-visibility','auto')&&CSS.supports('contain-intrinsic-block-size','auto 16rem'))){
    for(const section of [banner,visit]){
      await expect(section).toHaveCSS('content-visibility','auto');
      expect(await section.evaluate(el=>getComputedStyle(el).containIntrinsicBlockSize)).toMatch(/auto.*px/);
    }
  }
  await expect(page.getByRole('button',{name:'Add Mutton with bone',exact:true})).toBeEnabled();
  await page.getByRole('navigation',{name:'Shop navigation'}).getByRole('link',{name:'Contact',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Visit the shop'})).toBeInViewport();
  const map=visit.getByRole('link',{name:'Find us on Google Maps'});
  await map.focus();
  await expect(map).toBeFocused();
  await expect.poll(()=>map.evaluate(el=>{const r=el.getBoundingClientRect();const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return !!hit&&el.contains(hit);})).toBe(true);
  await banner.scrollIntoViewIfNeeded();
  await expect(banner.getByRole('heading')).toBeInViewport();
  await expect(banner.getByRole('img')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:320,height:700}});
  try{
    const staticPage=await context.newPage();
    await staticPage.goto('/#visit-title');
    await expect(staticPage.getByRole('heading',{name:'Visit the shop'})).toBeInViewport();
    await expect(staticPage.getByRole('link',{name:'Find us on Google Maps'})).toBeVisible();
    expect(await staticPage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  }finally{await context.close();}
});

test('unselected products share inert quantity markup and retain selected control identity',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  const response=await page.goto('/');
  const html=await response!.text();
  expect(await page.evaluate(markup=>new DOMParser().parseFromString(markup,'text/html').querySelectorAll('.product-card .stepper').length,html)).toBe(0);
  expect(await page.locator('.product-card .stepper').count()).toBe(0);
  expect(new TextEncoder().encode(html).byteLength).toBeLessThanOrEqual(58000);
  const card=page.locator('.product-card[data-product="mutton-bone"]');
  const add=card.getByRole('button',{name:'Add Mutton with bone',exact:true});
  await expect(add).toBeEnabled();
  await add.focus();await add.press('Enter');
  const inc=card.getByRole('button',{name:'Increase Mutton with bone',exact:true});
  const dec=card.getByRole('button',{name:'Reduce Mutton with bone',exact:true});
  await expect(inc).toBeFocused();
  await inc.evaluate(el=>el.dataset.qaIdentity='original');
  await inc.press('Enter');
  await expect(inc).toHaveAttribute('data-qa-identity','original');
  await expect(inc).toBeFocused();
  await expect(page.locator('.product-card .stepper')).toHaveCount(1);
  await page.reload();
  await expect(card.locator('output')).toHaveText('1 kg');
  await expect(page.locator('.product-card .stepper')).toHaveCount(1);
  await dec.focus();await dec.press('Enter');await dec.press('Enter');
  await expect(add).toBeFocused();
  await expect(page.locator('.product-card .stepper')).toHaveCount(0);
});

test('repeated storefront icons share valid local symbols and reduce initial markup',async({page,browser})=>{
  const response=await page.goto('/');
  const html=await response!.text();
  expect(Buffer.byteLength(html)).toBeLessThanOrEqual(57000);
  const names=['message','phone','pin','truck','scale','basket','store','arrow'];
  const inspect=async(p:typeof page)=>{
    for(const name of names){
      const definition=p.locator('symbol[id="moin-g-'+name+'"]');
      await expect(definition).toHaveCount(1);
      const uses=p.locator('use[href="#moin-g-'+name+'"]');
      expect(await uses.count()).toBeGreaterThanOrEqual(2);
    }
    const call=p.getByRole('link',{name:'Call',exact:true});
    await expect(call).toBeVisible();
    const geometry=await call.locator('svg use').evaluate(el=>{
      const box=(el as SVGGraphicsElement).getBBox();
      return {width:box.width,height:box.height};
    });
    expect(geometry.width).toBeGreaterThan(0);
    expect(geometry.height).toBeGreaterThan(0);
  };
  await inspect(page);
  await page.getByRole('button',{name:'Add Mutton with bone',exact:true}).click();
  await page.getByRole('button',{name:'Review request'}).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});
  try{
    const staticPage=await context.newPage();await staticPage.goto('/');
    await inspect(staticPage);
    await expect(staticPage.getByRole('link',{name:'Ask on WhatsApp',exact:true})).toBeVisible();
  }finally{await context.close();}
});

test('static storefront keeps responsive geometry and contact paths with one initial stylesheet',async({browser,request})=>{
  for(const path of ['/','/index.html']){
    const response=await request.get(path);
    expect(response.ok()).toBe(true);
    const origin=new URL(response.url()).origin;
    for(const width of [390,1280]){
      const context=await browser.newContext({viewport:{width,height:844},javaScriptEnabled:false});
      try{
        const page=await context.newPage();
        await page.goto(origin+path);
        const links=await page.locator('head link[rel="stylesheet"]').evaluateAll(nodes=>nodes.map(node=>{
          const link=node as HTMLLinkElement;
          return {href:new URL(link.href).pathname,media:link.media};
        }));
        expect(links).toHaveLength(1);
        expect(links[0].media).toBe('');
        expect(response.headers()['link']).toContain('<'+links[0].href+'>; rel=preload; as=style');
        const asset=await request.get(links[0].href);
        expect(asset.ok()).toBe(true);
        expect((await asset.body()).byteLength).toBeLessThanOrEqual(31000);
        const hero=page.locator('.approved-hero');
        await expect(hero).toBeVisible();
        await expect(hero.locator('.market-hero-photo img')).toHaveCSS('object-fit',width>=640?'contain':'cover');
        if(width>=640)await expect(hero).toHaveCSS('min-height','220px');
        await expect(page.getByRole('heading',{name:'Choose your cuts'})).toBeVisible();
        await expect(page.locator('.product-card')).toHaveCount(12);
        const direct=page.getByRole('link',{name:'Ask on WhatsApp',exact:true});
        await expect(direct).toBeVisible();
        expect(new URL((await direct.getAttribute('href'))!).pathname).toBe('/918143730054');
        await expect(page.getByRole('link',{name:'Call',exact:true})).toBeVisible();
        if(path==='/'){
          const screenshot=await page.screenshot({type:'jpeg',quality:55,animations:'disabled'});
          await test.info().attach('single-sheet-nojs-'+width,{body:screenshot,contentType:'image/jpeg'});
          console.log('MOIN_SINGLE_SHEET_NOJS_'+width+' '+screenshot.toString('base64'));
        }
      }finally{await context.close();}
    }
  }
});

for(const missing of ['search','rate'] as const){
  test('controller initialization failure ('+missing+') restores the static direct-contact fallback',async({page})=>{
  // Break required markup in isolated HTML; real modules and CSS still load.
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  let mutated=false;
  await page.route('**/',async route=>{
    if(route.request().resourceType()!=='document')return route.continue();
    const response=await route.fetch();
    const html=await response.text();
    const marker='data-role="'+missing+'"';
    expect(html).toContain(marker);
    mutated=true;
    await route.fulfill({response,body:html.replace(marker,'data-role="qa-missing-'+missing+'"')});
  });
  await page.goto('/');
  expect(mutated).toBe(true);
  await page.waitForLoadState('networkidle');
  await expect(page.locator('[data-role="status"]')).toHaveText('Shopping controls unavailable · call or message the shop to enquire.');
  const controls=page.locator('[data-style-gated]');
  expect(await controls.count()).toBeGreaterThan(13);
  for(const control of await controls.all())await expect(control).toBeDisabled();
  await expect(page.getByRole('navigation',{name:'Shop navigation',includeHidden:true})).toBeHidden();
  const fallback=page.getByRole('link',{name:'Ask on WhatsApp',exact:true});
  await expect(fallback).toBeVisible();
  await expect(fallback).toHaveAttribute('href',/wa\.me\/918143730054$/);
  await expect(page.getByRole('link',{name:'Call',exact:true})).toBeVisible();
  await expect(page.locator('.product-card')).toHaveCount(12);
  await expect(page.getByRole('heading',{name:'Choose your cuts'})).toBeVisible();
  expect(errors).toEqual([]);
  });
}

test('static card state is not rewritten on startup or unchanged catalogue renders',async({page})=>{
  await page.addInitScript(()=>{
    const counts:Record<string,number>={};
    Object.defineProperty(window,'__moinCardWrites',{value:counts});
    new MutationObserver(records=>{
      for(const record of records){
        const element=record.target;
        if(!(element instanceof HTMLElement)||!element.closest('.product-card'))continue;
        const key=record.attributeName;
        if(key)counts[key]=(counts[key]??0)+1;
      }
    }).observe(document,{subtree:true,attributes:true,attributeFilter:['data-kind','data-selected','data-restricted']});
  });
  await page.goto('/');
  await expect(page.getByText('Live rates unavailable · ask the shop')).toBeVisible();
  await expect(page.getByRole('button',{name:'Add Mutton with bone',exact:true})).toBeEnabled();
  const writes=()=>page.evaluate(()=> (window as typeof window&{__moinCardWrites:Record<string,number>}).__moinCardWrites);
  const initial=await writes();
  expect(initial['data-kind']??0).toBe(0);
  expect(initial['data-selected']).toBe(12);
  expect(initial['data-restricted']).toBe(12);
  await page.getByRole('button',{name:'Add Mutton with bone',exact:true}).click();
  const card=page.locator('.product-card[data-product="mutton-bone"]');
  await expect(card).toHaveAttribute('data-selected','true');
  await expect(card.getByRole('button',{name:'Reduce Mutton with bone',exact:true})).toBeVisible();
  const selected=await writes();
  expect(selected['data-selected']).toBe(13);
  expect(selected['data-kind']??0).toBe(0);
  expect(selected['data-restricted']).toBe(12);
  await card.getByRole('button',{name:'Reduce Mutton with bone',exact:true}).click();
  await expect(card).toHaveAttribute('data-selected','false');
  await expect(card.getByRole('button',{name:'Add Mutton with bone',exact:true})).toBeEnabled();
  expect((await writes())['data-selected']).toBe(14);
  console.log('MOIN_STARTUP_CARD_WRITES '+JSON.stringify({initial,selected,final:await writes()}));
});
