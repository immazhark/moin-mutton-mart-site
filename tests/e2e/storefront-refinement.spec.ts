import {test,expect,type Page} from '@playwright/test';
import {cutNote} from '../support/cut-note';

// Phone geometry and basket behaviour from the storefront refinement: quantity labels, stable
// cards, one bottom region, collapsed notes and truthful action labels.
const ids=['mutton-bone','boneless','leg','head','paya','liver-set','boti','kidney','brain','live-chicken','boneless-chicken'];

async function open(page:Page,width:number,height=844){
  await page.setViewportSize({width,height});
  await page.goto('/');
  await expect(page.locator('.product-body .add').first()).toBeEnabled();
}
const add=(page:Page,id:string)=>page.locator(`.product-card[data-product="${id}"] .add`).click();

/** Overlap in px between each label's rendered text and its buttons; 0 when nothing touches. */
const overlaps=(page:Page,scope:string)=>page.locator(scope+' .stepper').evaluateAll(steppers=>steppers.map(s=>{
  const [minus,plus]=Array.from(s.querySelectorAll('button'),b=>b.getBoundingClientRect());
  const output=s.querySelector('output')!,range=document.createRange();
  range.selectNodeContents(output);
  const text=range.getBoundingClientRect();
  return {label:output.textContent,overlap:Math.max(0,minus.right-text.left,text.right-plus.left),clipped:output.scrollWidth>output.clientWidth,targets:[minus,plus].every(b=>b.width>=44&&b.height>=44)};
}));

for(const width of [320,360,390,430,768,1280])test(`quantity labels never touch their buttons at ${width}px`,async({page})=>{
  await open(page,width);
  for(const id of ids)await add(page,id);
  // A two-digit piece count and several sets are the longest labels.
  for(let i=0;i<9;i++)await page.locator('.product-card[data-product=kidney] .stepper [data-action=increase]').click();
  await page.locator('.product-card[data-product=paya] .stepper [data-action=increase]').click();
  const check=async(scope:string)=>{
    const found=await overlaps(page,scope);
    expect(found).toHaveLength(ids.length);
    for(const item of found)expect(item,scope).toMatchObject({overlap:0,clipped:false,targets:true});
    expect(found.map(f=>f.label)).toContain('2 sets (4 pieces each)');
    expect(found.map(f=>f.label)).toContain('11 pieces');
  };
  await check('.product-card');
  // The second name line (a local name, or what a set holds) keeps whole words, clear of the control.
  const names=page.locator('.product-card[data-selected=true] .local-cut-name');
  await expect(names).toHaveText(['Baghair Haddi','Raan','Liver, heart, lungs and spleen','Stomach and intestines']);
  expect(await names.evaluateAll(all=>all.flatMap(name=>{
    const control=name.closest('.product-card')!.querySelector('.stepper')!.getBoundingClientRect(),range=document.createRange();
    return Array.from(name.textContent!.matchAll(/\S+/g)).filter(word=>{
      range.setStart(name.firstChild!,word.index);range.setEnd(name.firstChild!,word.index+word[0].length);
      const [r,...rest]=range.getClientRects();
      return rest.length>0||r.right>control.left&&r.left<control.right&&r.bottom>control.top+2&&r.top<control.bottom-2;
    }).map(word=>word[0]);
  })),'broken or covered words').toEqual([]);
  await page.getByRole('button',{name:'Review request'}).click();
  await check('.line');
});

for(const width of [320,344,360,390,430,650,900])test(`a set quantity takes at most two lines at ${width}px`,async({page})=>{
  await open(page,width);
  const card=page.locator('.product-card[data-product=paya]');
  const lines=(scope:string)=>page.locator(scope+' .stepper').evaluate(s=>{
    const range=document.createRange(),tops:number[]=[];
    range.selectNodeContents(s.querySelector('output')!);
    for(const r of range.getClientRects())if(r.width>1&&!tops.some(t=>Math.abs(t-r.top)<5))tops.push(r.top);
    return {label:s.querySelector('output')!.textContent,lines:tops.length,buttons:Array.from(s.querySelectorAll('button'),b=>b.offsetWidth+'x'+b.offsetHeight)};
  });
  await add(page,'paya');
  for(const label of ['1 set (4 pieces)','2 sets (4 pieces each)','3 sets (4 pieces each)']){
    if(!label.startsWith('1'))await card.getByRole('button',{name:'Increase Paya'}).click();
    expect(await lines('.product-card[data-product=paya]')).toEqual({label,lines:2,buttons:['48x48','48x48']});
  }
  // The unit stays readable beside the name or the control, never under either.
  const [name,unit,control,body]=await Promise.all(['h3','.unit-hint','.stepper','.product-body'].map(async s=>(await card.locator(s).boundingBox())!));
  await expect(card.locator('.unit-hint')).toHaveText('Per set · 4 pieces');
  expect(unit.height,'two lines').toBeLessThanOrEqual(42);
  const text=await card.locator('h3').evaluate(h=>{const r=document.createRange();r.selectNodeContents(h);return r.getBoundingClientRect().right;});
  expect(unit.y>=name.y+name.height-2||unit.x>=text+8).toBe(true);
  expect(unit.y+unit.height<=control.y+2||unit.x+unit.width<=control.x).toBe(true);
  expect(control.x+control.width).toBeLessThanOrEqual(body.x+body.width+.5);
  await page.getByRole('button',{name:'Review request'}).click();
  expect(await lines('.line')).toEqual({label:'3 sets (4 pieces each)',lines:2,buttons:['48x48','48x48']});
});

for(const width of [320,390])test(`all 18 cuts stay separate and reachable at 200% text on ${width}px`,async({page})=>{
  await open(page,width);
  await page.evaluate(()=>document.documentElement.style.setProperty('font-size','200%','important'));
  const buttons=page.locator('.product-body .add');
  await expect(buttons).toHaveCount(18);
  for(const button of await buttons.all())await button.click();
  await expect(page.locator('[data-role=count]')).toHaveText('18 selected cuts');
  // The strip wraps instead of squeezing its count into one letter per line.
  expect((await page.locator('[data-role=count]').boundingBox())!.height).toBeLessThanOrEqual(80);
  const check=async(scope:string)=>{
    const found=await overlaps(page,scope);
    expect(found).toHaveLength(18);
    for(const item of found)expect(item,scope).toMatchObject({overlap:0,targets:true});
  };
  await check('.product-card');
  await page.getByRole('button',{name:'Review request'}).click();
  await check('.line');
  const clash=await page.locator('.line').evaluateAll(lines=>lines.filter(l=>{
    const a=l.querySelector('.stepper')!.getBoundingClientRect(),b=l.querySelector('.link-btn')!.getBoundingClientRect();
    return a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;
  }).length);
  expect(clash,'Remove overlaps the quantity control').toBe(0);
  expect(await page.getByRole('dialog').evaluate(d=>d.scrollWidth<=d.clientWidth)).toBe(true);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

for(const width of [320,360,390,430])test(`selecting a cut keeps its row and image steady at ${width}px`,async({page})=>{
  await open(page,width);
  const size=(id:string)=>page.locator(`.product-card[data-product="${id}"]`).evaluate(c=>{const i=c.querySelector('.cut-visual')!;return{card:(c as HTMLElement).offsetHeight,w:(i as HTMLElement).offsetWidth,h:(i as HTMLElement).offsetHeight};});
  for(const id of ids){
    const before=await size(id);
    await add(page,id);
    const after=await size(id);
    expect(after.card-before.card,id).toBeLessThanOrEqual(20);
    expect([after.w,after.h],id).toEqual([before.w,before.h]);
    expect(Math.abs(after.w-after.h),id).toBeLessThanOrEqual(1);
  }
});

for(const width of [320,390])test(`basket strip and dock share one compact region at ${width}px`,async({page})=>{
  await open(page,width);
  await add(page,'paya');
  await expect(page.locator('[data-role=count]')).toHaveText('1 selected cut');
  const box=async(s:string)=>(await page.locator(s).boundingBox())!;
  const [region,bar,dock]=await Promise.all(['.app-bottom','.basket-bar','.app-dock'].map(box));
  expect(region.height).toBeLessThanOrEqual(112);
  const gap=dock.y-(bar.y+bar.height);
  expect(gap).toBeGreaterThanOrEqual(4);
  expect(gap).toBeLessThanOrEqual(8);
  // The end of the page stays readable above the region.
  // Sections above can still settle to their real height, so scroll again on each try.
  await expect.poll(async()=>{await page.evaluate(()=>scrollTo(0,document.body.scrollHeight));const last=await box('.site-footer > p:last-child');return last.y+last.height<=(await box('.app-bottom')).y;}).toBe(true);
});

test('cut notes stay collapsed, summarise what was saved and reach the draft intact',async({page})=>{
  await open(page,390);
  await add(page,'paya');await add(page,'leg');
  await page.getByRole('button',{name:'Review request'}).click();
  const sheet=page.getByRole('dialog',{name:'Your request'});
  await expect(sheet.locator('.cut-note[open]')).toHaveCount(0);
  await expect(sheet.locator('.cut-note input:visible')).toHaveCount(0);
  const line=sheet.locator('.line[data-product=leg]'),note='Small "curry" pieces & no fat – تکہ';
  await (await cutNote(line)).fill(note);
  await line.locator('summary').click();
  await expect(line.locator('summary')).toHaveText('Edit note: '+note);
  await line.locator('[data-action=increase]').click();
  await expect(line.getByLabel('Cut or preparation (optional)')).toHaveValue(note);
  await sheet.getByRole('button',{name:'Close'}).click();
  await page.getByRole('button',{name:'Review request'}).click();
  await expect(line.locator('summary')).toHaveText('Edit note: '+note);

  const check=sheet.getByRole('button',{name:'Check rates and availability'});
  await expect(check.locator('.moin-icon')).toHaveAttribute('data-moin-icon','check');
  await expect(sheet.getByText('You send it.')).toHaveCount(1);
  await check.click();
  const link=sheet.getByRole('link',{name:'Continue with unpriced enquiry'});
  // No official WhatsApp art is supplied, so the action is words only.
  await expect(link.locator('.moin-icon')).toHaveCount(0);
  const url=new URL((await link.getAttribute('href'))!);
  expect(url.origin+url.pathname).toBe('https://wa.me/918143730054');
  const text=url.searchParams.get('text')!;
  expect(text).toContain(note);
  expect(text).toContain('\n');
});

for(const [width,height] of [[320,568],[390,844],[768,1024]] as const)test(`matches come straight after the search box while typing at ${width}px`,async({page})=>{
  await open(page,width,height);
  const search=page.getByRole('searchbox',{name:'Search the range'}),top=async(s:string)=>(await page.locator(s).first().boundingBox())!.y;
  const below=async()=>{const b=(await page.locator('.app-search').boundingBox())!;return b.y+b.height;};
  await search.click();
  // A phone keyboard leaves about 400px of the screen, so the match has to start well above that.
  for(const [query,match] of [['raan','#p-leg'],['gizzard','.photo-range li:not([hidden])'],['zzz','[data-role=no-results]']] as const){
    await search.fill('');await search.pressSequentially(query);
    await expect(page.locator(match)).toBeVisible();
    expect(await top(match)-await below(),query).toBeLessThanOrEqual(170);
    expect(await top('.hero'),query).toBeGreaterThan(await top(match));
    await expect(search).toBeFocused();
    await expect(search).toBeInViewport({ratio:1});
  }
  // The categories follow the matches, and choosing one shows what it leaves of the search.
  await search.fill('gizzard');
  expect(await top('.categories')).toBeGreaterThan(await top('.photo-range'));
  expect(await top('.hero')).toBeGreaterThan(await top('.categories'));
  await page.locator('.categories [data-category-filter=Mutton]').click();
  await expect(page.locator('[data-role=no-results]')).toBeInViewport({ratio:1});
  await page.locator('.categories [data-category-filter=All]').click();
  await expect(page.locator('.photo-range li:not([hidden])')).toBeInViewport();
  // Without a query the approved order returns.
  await search.fill('');
  expect(Math.abs(await top('.hero')-await below())).toBeLessThanOrEqual(1);
  expect(await top('.counter-groups')).toBeGreaterThan(await top('.categories'));
});

test('Enter in search closes the keyboard and brings the matches into view',async({page})=>{
  await open(page,390);
  const search=page.getByLabel('Search the range');
  await search.fill('raan');
  await search.press('Enter');
  await expect(search).not.toBeFocused();
  await expect(search).toHaveValue('raan');
  await expect(page.locator('[data-product=leg]')).toBeInViewport({ratio:1});
});

// A stale placeholder makes offscreen buttons overlap the next section and the page jump on scroll.
for(const width of [390,412,768,1280])test(`the contact section reserves about its real height at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:823});await page.goto('/');
  await expect(page.locator('.product-body .add').first()).toBeEnabled();
  const band=page.locator('.visit-band');const height=()=>band.evaluate(e=>e.getBoundingClientRect().height);
  const reserved=await height();
  await band.evaluate(e=>e.scrollIntoView());
  await expect(band.locator('img')).toBeInViewport();
  const real=await height();
  expect(Math.abs(real-reserved)).toBeLessThanOrEqual(real*.2);
  expect(real).toBeLessThanOrEqual(width>=640?760:920);
});
