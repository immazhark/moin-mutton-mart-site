import {test,expect,type Page} from '@playwright/test';

// MMM-UI-RC-01: add buttons, halal mark, first screen, cards and spacing.
// Navigation is in bottom-nav.spec.ts; the register is docs/qa/MOBILE-PREMIUM-UI-RC-01.md.
async function open(page:Page,width:number,height=844){
  await page.setViewportSize({width,height});
  await page.goto('/');
  await expect(page.locator('.product-body .add').first()).toBeEnabled();
  await page.evaluate(()=>document.fonts.ready);
}

for(const width of [320,390,768,1280])test(`every Add button is a centred 48 px target with its own name at ${width}px`,async({page})=>{
  await open(page,width);
  const buttons=await page.locator('.product-body .add').evaluateAll(all=>all.map(b=>{
    const box=b.getBoundingClientRect(),icon=b.querySelector('.moin-icon')!.getBoundingClientRect(),label=b.querySelector('.add-label')!.getBoundingClientRect();
    // On wide cards the icon and its visible label are centred together.
    const left=icon.left,right=label.width?label.right:icon.right;
    return {w:box.width,h:box.height,dx:(left+right)/2-(box.left+box.right)/2,dy:(icon.top+icon.bottom)/2-(box.top+box.bottom)/2};
  }));
  expect(buttons).toHaveLength(18);
  for(const b of buttons){
    expect(b.w).toBeGreaterThanOrEqual(48);expect(b.h).toBeGreaterThanOrEqual(48);
    expect(Math.abs(b.dx)).toBeLessThanOrEqual(.5);expect(Math.abs(b.dy)).toBeLessThanOrEqual(.5);
  }
  for(const card of await page.locator('.product-card').all()){
    const name=(await card.locator('h3').textContent())!.trim();
    await expect(card.locator('.add')).toHaveAccessibleName('Add '+name);
  }
});

test('Add gives the quantity control at once, in the unit of the product',async({page})=>{
  await open(page,390);
  for(const [id,first] of [['leg','500 g'],['liver','250 g'],['kidney','2 pieces'],['brain','1 piece'],['boti','1 set'],['paya','1 set (4 pieces)']] as const){
    // Read in the same task as the click: no confirmation or animation may delay the control.
    const label=await page.evaluate(product=>{
      const card=document.querySelector('#p-'+product)!;
      card.querySelector<HTMLButtonElement>('.add')!.click();
      return card.querySelector('.stepper output')?.textContent?.replace(/\s+/g,' ').trim();
    },id);
    expect(label,id).toBe(first);
  }
});

test('Add keeps a visible edge in forced colours and a ring for the keyboard',async({page})=>{
  await open(page,390);
  const add=page.locator('#p-leg .add');
  await add.focus();await page.keyboard.press('Shift+Tab');await page.keyboard.press('Tab');
  await expect(add).toBeFocused();
  await expect(add).toHaveCSS('outline-style','solid');
  expect(await add.evaluate(e=>parseFloat(getComputedStyle(e).outlineWidth))).toBeGreaterThanOrEqual(2);
  await page.emulateMedia({forcedColors:'active'});
  await expect(add).toHaveCSS('border-top-width','1px');
});

test('the halal mark is shown twice, named once, and claims no certificate',async({page})=>{
  await open(page,390);
  const seal=page.getByRole('img',{name:'Halal, Moin Mutton Mart'});
  await expect(seal).toHaveCount(1);
  await seal.scrollIntoViewIfNeeded();
  for(const mark of [seal,page.locator('.hero-halal img')])await expect.poll(()=>mark.evaluate((i:HTMLImageElement)=>i.complete&&i.naturalWidth>0)).toBe(true);
  await expect(page.locator('.market-hero')).toContainText('Halal, hand-slaughtered');
  await expect(page.getByRole('region',{name:'Halal, hand-slaughtered'})).toContainText('in front of our owner');
  expect(await page.locator('body').innerText()).not.toMatch(/certif(ied|icate)/i);
});

test('the three shop facts share one line for icons and one for text, each in two lines at most',async({page})=>{
  for(const width of [320,360,390,430,768,1280]){
    await open(page,width);
    const facts=await page.locator('.shop-promises p:not(.delivery-promise)').evaluateAll(all=>all.map(p=>{
      const icon=p.querySelector('.moin-icon')!.getBoundingClientRect(),text=p.querySelector('strong')!,r=text.getBoundingClientRect();
      return {icon:Math.round(icon.top),size:Math.round(icon.width),text:Math.round(r.top),lines:Math.round(r.height/parseFloat(getComputedStyle(text).lineHeight)),spill:text.scrollWidth-text.clientWidth};
    }));
    expect(facts).toHaveLength(3);
    for(const fact of facts){
      expect(fact.icon,width+'').toBe(facts[0].icon);expect(fact.size).toBe(width>=900?36:32);expect(fact.lines).toBeLessThanOrEqual(2);
      if(width<900)expect(fact.text,width+'').toBe(facts[0].text);
    }
  }
});

for(const [width,height] of [[360,740],[390,844],[430,932]] as const)test(`Cuts opens on the category row and one full product at ${width}x${height}`,async({page})=>{
  await open(page,width,height);
  await page.getByRole('navigation',{name:'Shop navigation'}).getByRole('link',{name:'Cuts'}).click();
  const categories=page.getByRole('group',{name:'Categories'}),first=page.locator('.product-card').first();
  await expect(categories).toBeInViewport({ratio:1});
  await expect.poll(async()=>(await first.boundingBox())!.y+(await first.boundingBox())!.height).toBeLessThanOrEqual((await page.locator('.app-bottom').boundingBox())!.y);
});

test('each group has one heading, and no heading repeats',async({page})=>{
  await open(page,390);
  const titles=await page.locator('main :is(h1,h2)').allInnerTexts();
  expect(new Set(titles).size).toBe(titles.length);
  await expect(page.locator('#cut-range :is(h1,h2,h3)')).toHaveCount(1);
  for(const group of await page.locator('.counter-group').all())await expect(group.locator('h1,h2')).toHaveCount(1);
});

for(const width of [390,900,1280,1440])test(`no text on a card touches its Add button at ${width}px`,async({page})=>{
  await open(page,width);
  const touching=await page.locator('.product-card').evaluateAll(cards=>cards.flatMap(card=>{
    const add=card.querySelector('.add')!.getBoundingClientRect();
    return [...card.querySelectorAll<HTMLElement>('h3,.local-cut-name,.unit-hint,.rate,.image-note')].filter(e=>{
      const r=e.getBoundingClientRect();
      return r.width&&r.right>add.left&&r.left<add.right&&r.bottom>add.top&&r.top<add.bottom;
    }).map(e=>card.id+' '+e.className);
  }));
  expect(touching).toEqual([]);
  const notes=page.locator('.image-note');
  await expect(notes).toHaveCount(3);
  for(const note of await notes.all())await expect(note).toBeVisible();
});

test('the product name opens the details and the photo button stays the named control',async({page})=>{
  await open(page,390);
  await page.locator('#p-leg h3').click();
  const detail=page.getByRole('dialog',{name:'Mutton leg piece'});
  await expect(detail).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button',{name:'View Mutton leg piece — Product photo'})).toBeFocused();
});

for(const width of [360,390,430,768,1280])test(`the cut guide leaves no empty band at ${width}px`,async({page})=>{
  await open(page,width);
  await page.locator('#atlas').scrollIntoViewIfNeeded();
  await expect(page.locator('.guide.live')).toBeVisible();
  const gap=await page.locator('#atlas').evaluate(e=>e.getBoundingClientRect().bottom-e.querySelector('.atlas-link')!.getBoundingClientRect().bottom);
  expect(gap).toBeLessThanOrEqual(48);
});

for(const [width,height] of [[320,568],[390,844],[1280,800]] as const)test(`the details keep Add to basket in view at ${width}x${height}`,async({page})=>{
  await open(page,width,height);
  await page.locator('#p-leg h3').click();
  const detail=page.getByRole('dialog',{name:'Mutton leg piece'}),add=detail.getByRole('button',{name:/^Add 500 g/});
  await expect(add).toBeInViewport({ratio:1});
  // On an ordinary screen the quantity choice is above it, without scrolling.
  const choice=detail.getByRole('group',{name:'Choose quantity'});
  if(height>=800)expect((await choice.boundingBox())!.y+(await choice.boundingBox())!.height).toBeLessThanOrEqual((await add.boundingBox())!.y);
  // A control reached by keyboard is never under the fixed action.
  const last=choice.getByRole('button').last();
  await detail.getByRole('button',{name:'Close cut details'}).focus();
  for(let i=0;i<8&&!await last.evaluate(el=>el===document.activeElement);i++)await page.keyboard.press('Tab');
  await expect(last).toBeFocused();
  const [chip,action]=await Promise.all([last.boundingBox(),add.boundingBox()]);
  expect(chip!.y+chip!.height).toBeLessThanOrEqual(action!.y);
  await add.click();
  await expect(page.locator('#p-leg .stepper output')).toHaveText('500 g');
});

test('the basket count stays inside its badge at 200% text',async({page})=>{
  await open(page,390);
  await page.locator('#p-leg .add').click();
  await page.evaluate(()=>document.documentElement.style.setProperty('font-size','200%','important'));
  const fits=await page.locator('.dock-count').evaluate(el=>{const range=document.createRange();range.selectNodeContents(el);const r=el.getBoundingClientRect();return r.height>=parseFloat(getComputedStyle(el).fontSize)*1.4&&range.getBoundingClientRect().width<=r.width;});
  expect(fits).toBe(true);
});

for(const width of [320,360,390,430,900])test(`a price stays in one piece on a selected card at ${width}px`,async({page})=>{
  await open(page,width);
  // This build has no catalogue, so the test writes a price of the largest usual length into the cards.
  for(const id of ['mutton-bone','boti','live-chicken']){
    await page.locator('#p-'+id+' .add').click();
    const card=page.locator('#p-'+id);
    await expect(card).toHaveAttribute('data-selected','true');
    const seen=await card.evaluate(el=>{
      const rate=el.querySelector<HTMLElement>('.rate')!,note=el.querySelector<HTMLElement>('.availability')!;
      rate.dataset.kind='price';rate.textContent='\u20b91,234.00 / piece';note.hidden=false;note.textContent='Confirm availability';
      const lines=(e:Element)=>{const r=document.createRange();r.selectNodeContents(e);return new Set([...r.getClientRects()].map(b=>Math.round(b.top))).size;};
      const a=rate.getBoundingClientRect(),b=el.querySelector('.stepper')!.getBoundingClientRect(),c=el.getBoundingClientRect();
      return {price:lines(rate),note:lines(note),overlap:a.left<b.right&&a.right>b.left&&a.top<b.bottom-1&&a.bottom>b.top+1,inside:a.right<=c.right&&a.bottom<=c.bottom};
    });
    expect(seen,id).toEqual({price:1,note:1,overlap:false,inside:true});
  }
});
