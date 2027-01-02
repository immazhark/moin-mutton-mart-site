import {test,expect,type Page} from '@playwright/test';

// Bottom navigation behaviour (NAV-01 to NAV-09). Each test checks the destination the customer
// sees, not the number of pixels the page moved.
const PHONES=[{width:360,height:740},{width:390,height:844},{width:430,height:932}];
const names=['Home','Cuts','Basket','Contact'] as const;
type Name=typeof names[number];

const nav=(page:Page)=>page.getByRole('navigation',{name:'Shop navigation'});
const item=(page:Page,name:Name)=>name==='Basket'?nav(page).getByRole('button',{name:/^Basket/}):nav(page).getByRole('link',{name,exact:true});
const active=(page:Page)=>nav(page).locator('[aria-current]').evaluateAll(all=>all.map(el=>el.textContent!.replace(/\d+/g,'').trim()));
const top=(page:Page,selector:string)=>page.locator(selector).first().evaluate(el=>el.getBoundingClientRect().top);
const jump=(page:Page,y:number)=>page.evaluate(to=>scrollTo({top:to,behavior:'instant'}),y);

async function open(page:Page,size=PHONES[1],path='/'){
  await page.setViewportSize(size);
  await page.goto(path);
  await expect(page.locator('.product-body .add').first()).toBeEnabled();
}
/** The destination is on screen, near the top, and the bar marks exactly that item. */
async function arrived(page:Page,name:Exclude<Name,'Basket'>){
  const target={Home:'.market-hero',Cuts:'#shop-title',Contact:'#visit-title'}[name];
  await expect(page.locator(target)).toBeInViewport();
  await expect.poll(()=>top(page,target),{message:name+' is near the top'}).toBeLessThan(200);
  await expect.poll(()=>top(page,target)).toBeGreaterThanOrEqual(0);
  await expect.poll(()=>active(page)).toEqual([name]);
}

for(const size of PHONES)test(`each item reaches its own destination from any start at ${size.width}x${size.height}`,async({page})=>{
  await open(page,size);
  const end=await page.evaluate(()=>document.documentElement.scrollHeight);
  const places:Record<string,number>={};
  for(const from of [0,1500,end])for(const name of ['Cuts','Contact','Home'] as const){
    await jump(page,from);
    await item(page,name).click();
    await arrived(page,name);
    places[name]=await page.evaluate(()=>scrollY);
  }
  // NAV-02: three items, three places.
  expect(places.Cuts-places.Home).toBeGreaterThan(200);
  expect(places.Contact-places.Cuts).toBeGreaterThan(1000);
  // Cuts shows the category choice and the start of the first product group.
  await item(page,'Cuts').click();
  await expect(page.getByRole('group',{name:'Categories'})).toBeInViewport({ratio:1});
  await expect(page.locator('#cut-group-0')).toBeInViewport();
});

test('targets are large enough, never disabled, and share one icon line and one label line',async({page})=>{
  for(const size of [{width:320,height:640},...PHONES,{width:768,height:1024}]){
    await open(page,size);
    await expect(nav(page).locator('a,button')).toHaveCount(4);
    await expect(nav(page).locator(':disabled')).toHaveCount(0);
    const boxes=await nav(page).locator('a,button').evaluateAll(all=>all.map(el=>{
      const rect=(e:Element)=>e.getBoundingClientRect(),icon=rect(el.querySelector('.moin-icon')!),label=rect(el.querySelector('.dock-label')!);
      return {name:el.querySelector('.dock-label')!.textContent,w:rect(el).width,h:rect(el).height,iconTop:icon.top,iconW:parseFloat(getComputedStyle(el.querySelector('.moin-icon')!).width),labelBottom:label.bottom,dx:(icon.left+icon.right-label.left-label.right)/2};
    }));
    expect(boxes.map(b=>b.name)).toEqual([...names]);
    for(const box of boxes){
      expect(box.w,box.name!).toBeGreaterThanOrEqual(48);
      expect(box.h,box.name!).toBeGreaterThanOrEqual(48);
      expect(box.iconW,box.name!).toBe(28);
      expect(Math.abs(box.dx),box.name+' icon over label').toBeLessThanOrEqual(1);
      expect(Math.abs(box.iconTop-boxes[0].iconTop),box.name!).toBeLessThanOrEqual(1);
      expect(Math.abs(box.labelBottom-boxes[0].labelBottom),box.name!).toBeLessThanOrEqual(1);
    }
  }
});

test('the active item follows manual scrolling through to the last section',async({page})=>{
  await open(page);
  expect(await active(page)).toEqual(['Home']);
  for(const [selector,name] of [['#cut-group-1','Cuts'],['#atlas','Cuts'],['.visit-band','Contact'],['.market-hero','Home']] as const){
    await page.locator(selector).evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
    await expect.poll(()=>active(page),{message:selector,timeout:2000}).toEqual([name]);
  }
  // The last section is short, so its top never reaches the top of the screen.
  await jump(page,1e6);
  await expect.poll(()=>active(page)).toEqual(['Contact']);
  // The active item is shown by more than colour: its solid art and a heavier label, without a decorative container.
  const look=(name:Parameters<typeof item>[1])=>item(page,name).evaluate(el=>({art:getComputedStyle(el.querySelector('.moin-icon')!).backgroundImage,weight:Number(getComputedStyle(el).fontWeight),edge:getComputedStyle(el).borderTopColor,bg:getComputedStyle(el).backgroundColor}));
  const [on,off]=[await look('Contact'),await look('Home')];
  expect(on.art).toContain('/selected.');expect(off.art).not.toContain('/selected.');
  expect(on.weight).toBeGreaterThan(off.weight);
  expect(on.edge).toBe(off.edge);
  expect(on.bg).toBe(off.bg);
  expect(on.bg).toBe('rgba(0, 0, 0, 0)');
});

test('an empty basket opens, explains itself, and Browse cuts leads to the cuts',async({page})=>{
  await open(page);
  await item(page,'Contact').click();
  await arrived(page,'Contact');
  const basket=item(page,'Basket');
  await expect(basket).toHaveAccessibleName('Basket, 0 items');
  await basket.click();
  const sheet=page.getByRole('dialog',{name:'Your request'});
  await expect(sheet).toBeVisible();
  await expect(sheet.getByText('Your basket is empty')).toBeVisible();
  await expect(sheet.getByRole('button',{name:'Check rates and availability'})).toBeHidden();
  expect(await active(page)).toEqual(['Basket']);
  // Close returns to the same place, the same active item and the same control.
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(basket).toBeFocused();
  await arrived(page,'Contact');
  await basket.click();
  await sheet.getByRole('button',{name:'Browse cuts'}).click();
  await expect(sheet).toBeHidden();
  await arrived(page,'Cuts');
  // Keyboard and screen reader users continue from the same place.
  await expect(page.locator('#shop-title')).toBeFocused();
});

test('a basket with cuts opens the existing request and keeps its contents',async({page})=>{
  await open(page);
  await page.getByRole('button',{name:'Add Mutton leg piece',exact:true}).click();
  const basket=item(page,'Basket');
  await expect(basket).toHaveAccessibleName('Basket, 1 item');
  await expect(basket.locator('[data-role=dock-count]')).toHaveText('1');
  await basket.click();
  const sheet=page.getByRole('dialog',{name:'Your request'});
  await expect(sheet.locator('.line')).toHaveCount(1);
  await expect(sheet.getByText('Your basket is empty')).toBeHidden();
  await expect(sheet.getByRole('button',{name:'Check rates and availability'})).toBeVisible();
  await page.goBack();
  await expect(sheet).toBeHidden();
  await expect(basket).toBeFocused();
  for(const name of ['Contact','Home','Cuts'] as const){await item(page,name).click();await arrived(page,name);}
  await basket.click();
  await expect(sheet.locator('.line')).toHaveCount(1);
});

test('Back closes an empty basket, and Forward does not trap the customer in it',async({page})=>{
  await open(page);
  await item(page,'Basket').click();
  const sheet=page.getByRole('dialog',{name:'Your request'});
  await expect(sheet).toBeVisible();
  await page.goBack();
  await expect(sheet).toBeHidden();
  await expect.poll(()=>active(page)).toEqual(['Home']);
  // Forward reopens a request with cuts in it, never an empty one; the basket item still works.
  await page.goForward();
  await expect(sheet).toBeHidden();
  await item(page,'Basket').click();
  await expect(sheet).toBeVisible();
});

test('direct links and browser history keep the destination and the active item together',async({page})=>{
  await open(page,PHONES[1],'/#visit-title');
  await arrived(page,'Contact');
  await page.goto('/privacy/');
  await open(page,PHONES[1],'/#cut-range');
  await arrived(page,'Cuts');
  await item(page,'Contact').click();
  await arrived(page,'Contact');
  await page.goBack();
  await arrived(page,'Cuts');
});

test('the bar works by keyboard and with reduced motion',async({page,browserName})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await open(page);
  for(const name of ['Cuts','Contact','Home'] as const){
    await item(page,name).focus();
    await page.keyboard.press('Enter');
    await arrived(page,name);
  }
  await item(page,'Basket').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog',{name:'Your request'})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(item(page,'Basket')).toBeFocused();
  // Safari skips links on Tab by default.
  if(browserName==='webkit')return;
  await item(page,'Home').focus();
  for(const name of names.slice(1)){await page.keyboard.press('Tab');await expect(item(page,name)).toBeFocused();}
});

test.describe('touch',()=>{
  test.use({hasTouch:true});
  test('a tap reaches each destination and opens the basket',async({page})=>{
    await open(page,PHONES[0]);
    for(const name of ['Contact','Cuts','Home'] as const){await item(page,name).tap();await arrived(page,name);}
    await item(page,'Basket').tap();
    await expect(page.getByRole('dialog',{name:'Your request'})).toBeVisible();
  });
});

test('a phone has one basket control; the desktop header has one too',async({page})=>{
  await open(page);
  const header=page.locator('[data-header-order]');
  await expect(header).toBeHidden();
  await expect(page.locator('.site-header').getByRole('link',{name:'Call',exact:true})).toBeVisible();
  await page.setViewportSize({width:1280,height:800});
  await expect(header).toBeVisible();
  await header.click();
  const sheet=page.getByRole('dialog',{name:'Your request'});
  await expect(sheet.getByText('Your basket is empty')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(header).toBeFocused();
});

test('the desktop header uses the same words, destinations and active item',async({page})=>{
  await open(page,{width:1280,height:800});
  const header=page.getByRole('navigation',{name:'Sections'}),current=()=>header.locator('[aria-current]').allInnerTexts();
  await expect(header.getByRole('link')).toHaveText(['Home','Cuts','Know your cuts','Contact']);
  expect(await current()).toEqual(['Home']);
  for(const [name,target] of [['Contact','#visit-title'],['Cuts','#shop-title'],['Know your cuts','#atlas h2'],['Home','.market-hero']] as const){
    await header.getByRole('link',{name,exact:true}).evaluate((el:HTMLElement)=>el.click());
    await expect(page.locator(target).first()).toBeInViewport();
    await expect.poll(()=>top(page,target),{message:name}).toBeLessThan(200);
    await expect.poll(current,{message:name}).toEqual([name]);
  }
});

test('opening the basket over the desktop hero shows no part of the hidden bar',async({page})=>{
  await open(page,{width:1280,height:800});
  await page.getByRole('link',{name:'Your request'}).click();
  await expect(page.getByRole('dialog',{name:'Your request'})).toBeVisible();
  expect(await page.locator('.app-bottom *').evaluateAll(all=>all.filter(el=>getComputedStyle(el).visibility==='visible').length)).toBe(0);
});

test('every link to a place on this page has that place',async({page})=>{
  await open(page);
  const missing=await page.locator('a[href^="#"]').evaluateAll(all=>all.map(a=>a.getAttribute('href')!.slice(1)).filter(id=>!document.getElementById(id)));
  expect(missing).toEqual([]);
});
