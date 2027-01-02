import {test,expect,type Page} from '@playwright/test';

// V3 section 07: the header stays on screen, and never covers what a link, a search or the keyboard brings into view.
// 640x400 is a 1280x800 window at 200% zoom.
const SIZES=[[320,640],[390,844],[844,390],[640,400],[768,1024],[1440,900]] as const;

async function open(page:Page,width:number,height:number){
  await page.setViewportSize({width,height});
  await page.goto('/');
  await expect(page.locator('#catalogue[data-mounted]')).toBeAttached();
}
/** The header's lower edge, or -1 when it is not at the top or something covers it. */
const headerEdge=(page:Page)=>page.evaluate(()=>{
  const header=document.querySelector('.site-header')!,box=header.getBoundingClientRect();
  const on=[.2,.8].every(x=>header.contains(document.elementFromPoint(innerWidth*x,box.height/2)));
  return Math.abs(box.top)<1&&on?box.bottom:-1;
});
const to=(page:Page,share:number)=>page.evaluate(s=>scrollTo({top:(document.documentElement.scrollHeight-innerHeight)*s,behavior:'instant'}),share);

for(const [width,height] of SIZES)test(`the header stays on screen in both directions at ${width}x${height}`,async({page})=>{
  await open(page,width,height);
  for(const share of [0,.5,1,.5,0]){
    await to(page,share);
    await expect.poll(()=>headerEdge(page),{message:'at '+share*100+'%'}).toBeGreaterThan(40);
    expect(await headerEdge(page)).toBeLessThan(height*.25);
  }
});

for(const [width,height] of SIZES)test(`in-page links and search stop below the header at ${width}x${height}`,async({page})=>{
  await open(page,width,height);
  const top=(selector:string)=>page.locator(selector).first().evaluate(el=>el.getBoundingClientRect().top);
  for(const id of ['cut-range','atlas','visit-title','cut-group-2']){
    await page.locator(`a[href="#${id}"]`).first().evaluate((a:HTMLAnchorElement)=>a.click());
    await expect.poll(async()=>{const gap=await top('#'+id)-await headerEdge(page);return gap>=8&&gap<=48;},{message:id}).toBe(true);
  }
  await page.locator('[data-role=search]').fill('raan');
  await page.locator('[data-role=search]').press('Enter');
  await expect.poll(async()=>await top('.product-card:not([hidden])')-await headerEdge(page)).toBeGreaterThanOrEqual(0);
});

test('Home returns to the very top, and the header link works from the end of the page',async({page})=>{
  await open(page,1440,900);
  await to(page,1);
  await page.getByRole('navigation',{name:'Sections'}).getByRole('link',{name:'Home'}).click();
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(0);
});

for(const [width,height] of [[390,844],[1440,900]] as const)test(`keyboard focus is never behind the header or the bottom bar at ${width}px`,async({page})=>{
  await open(page,width,height);
  await page.locator('#p-leg .add').click();
  const covered:string[]=[];
  const step=async(key:string,times:number)=>{
    for(let i=0;i<times;i++){
      await page.keyboard.press(key);
      const name=await page.evaluate(()=>{
        const el=document.activeElement!,box=el.getBoundingClientRect(),header=document.querySelector('.site-header')!,bar=document.querySelector('.app-bottom')!;
        if(el===document.body||header.contains(el)||bar.contains(el)||el.matches('.skip'))return '';
        const edge=header.getBoundingClientRect().bottom,floor=getComputedStyle(bar).position==='fixed'&&getComputedStyle(bar).visibility==='visible'?[...bar.children].filter(c=>c.getClientRects().length).map(c=>c.getBoundingClientRect()).filter(r=>r.left<box.right&&r.right>box.left).reduce((y,r)=>Math.min(y,r.top),innerHeight):innerHeight;
        return box.top<edge-1&&box.height<innerHeight/2||box.bottom>floor+1&&box.height<innerHeight/2?(el.getAttribute('aria-label')??el.textContent??el.tagName).trim().slice(0,40)+` ${Math.round(box.top)}-${Math.round(box.bottom)}`:'';
      });
      if(name)covered.push(key+': '+name);
    }
  };
  await step('Tab',45);await step('Shift+Tab',30);
  expect(covered).toEqual([]);
});

test('dialogs stand above the header, and the header is back after they close',async({page})=>{
  await open(page,390,844);
  await to(page,.5);
  await page.getByRole('navigation',{name:'Shop navigation'}).getByRole('button',{name:/Basket/}).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(await headerEdge(page)).toBe(-1);
  await page.keyboard.press('Escape');
  await expect.poll(()=>headerEdge(page)).toBeGreaterThan(40);
});

test('with text at 200% the header stays compact and the jumps follow its real height',async({page})=>{
  await open(page,390,844);
  await page.evaluate(()=>{document.documentElement.style.fontSize='200%';});
  await page.locator('a[href="#cut-range"]').first().evaluate((a:HTMLAnchorElement)=>a.click());
  await expect.poll(async()=>await page.locator('#cut-range').evaluate(el=>el.getBoundingClientRect().top)-await headerEdge(page)).toBeGreaterThanOrEqual(8);
  expect(await headerEdge(page)).toBeLessThan(844*.25);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
