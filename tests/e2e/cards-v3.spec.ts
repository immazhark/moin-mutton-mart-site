import {test,expect,type Page} from '@playwright/test';

// V3 directive 09.1, 09.5 and 09.6: chosen category, aligned product rows and representative-image labels.
async function open(page:Page,width:number,height=900){
  await page.setViewportSize({width,height});
  await page.goto('/');
  await expect(page.locator('.product-body .add').first()).toBeEnabled();
  await page.evaluate(()=>document.fonts.ready);
}

for(const width of [320,390,768,1440])test(`a chosen category has a surface, an edge and a check, no underline, and moves nothing at ${width}px`,async({page})=>{
  await open(page,width);
  const row=page.getByRole('group',{name:'Categories'});
  const look=()=>row.getByRole('button').evaluateAll(all=>all.map(b=>{
    const style=getComputedStyle(b),check=getComputedStyle(b,'::after'),label=b.querySelector<HTMLElement>('.category-label')!;
    return {
      chosen:b.getAttribute('aria-pressed')==='true',
      place:[b,...b.children].filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect(),p=b.parentElement!.getBoundingClientRect();return [r.left-p.left,r.top-p.top,r.width,r.height].map(Math.round).join();}),
      look:[style.borderColor,style.backgroundColor,style.boxShadow,check.content!=='none'&&check.backgroundImage!=='none'].join('|'),
      check:check.content!=='none',underline:getComputedStyle(label).textDecorationLine,spill:label.scrollWidth-label.clientWidth,
      words:[...label.textContent!.matchAll(/\S+/g)].filter(w=>{const r=document.createRange();r.setStart(label.firstChild!,w.index);r.setEnd(label.firstChild!,w.index+w[0].length);return r.getClientRects().length>1;}).length,
    };
  }));
  const first=await look(),chosenLook=first[0].look;
  for(const [i,name] of ['All','Mutton','Speciality cuts','Chicken'].entries()){
    await page.locator(`[data-category-filter="${name}"]`).click();
    await page.mouse.move(0,0);
    await expect.poll(async()=>(await look())[i].look).toBe(chosenLook);
    const now=await look();
    expect(now.map(t=>t.place)).toEqual(first.map(t=>t.place));
    for(const [j,tile] of now.entries()){
      expect(tile).toMatchObject({chosen:i===j,check:i===j,underline:'none',words:0});
      expect(tile.spill).toBeLessThanOrEqual(0);
      if(i!==j)expect(tile.look).not.toBe(chosenLook);
    }
  }
});

test('keyboard focus stays visible on the chosen category in forced colours',async({page})=>{
  await open(page,390);
  await page.emulateMedia({forcedColors:'active'});
  const all=page.locator('[data-category-filter=All]'),ring=()=>all.evaluate(e=>getComputedStyle(e).outlineOffset);
  const rest=await ring();
  await all.focus();await page.keyboard.press('Shift+Tab');await page.keyboard.press('Tab');
  await expect(all).toBeFocused();
  expect(await ring()).not.toBe(rest);
});

for(const width of [900,1280,1440])test(`cards in a row share their lines at ${width}px`,async({page})=>{
  await open(page,width);
  // This build has no catalogue, so the test writes made-up rates and stock words of different length.
  await page.locator('#p-leg .add').click();await page.locator('#p-boti .add').click();
  const rows=await page.evaluate(()=>{
    document.querySelectorAll<HTMLElement>('.product-card').forEach((card,i)=>{
      const rate=card.querySelector<HTMLElement>('.rate')!,stock=card.querySelector<HTMLElement>('.availability')!;
      if(i%3){rate.dataset.kind='price';rate.textContent=i%2?'₹1,234.50 / kg':'₹99 / piece';}
      if(i%4){stock.hidden=false;stock.textContent='Confirm availability';}
    });
    return [...document.querySelectorAll('.product-grid')].flatMap(grid=>{
      const groups=new Map<number,Element[]>();
      for(const card of grid.children){const top=Math.round(card.getBoundingClientRect().top);groups.set(top,[...groups.get(top)??[],card]);}
      const rows=[...groups.values()],columns=rows[0].length;
      return rows.map(cards=>({empty:columns-cards.length,lines:Object.fromEntries(['h3','.unit-hint','.rate','.add:not([hidden]),.stepper'].map(s=>[s,new Set(cards.map(c=>Math.round(c.querySelector(s)!.getBoundingClientRect().top))).size])),heights:new Set(cards.map(c=>Math.round(c.getBoundingClientRect().height))).size,
        controls:cards.every(c=>c.querySelector('.add:not([hidden]),.stepper')!.getBoundingClientRect().height===48)}));
    });
  });
  for(const row of rows){
    expect(row.lines).toEqual({h3:1,'.unit-hint':1,'.rate':1,'.add:not([hidden]),.stepper':1});
    expect(row).toMatchObject({heights:1,controls:true});
    expect(row.empty).toBeLessThanOrEqual(1);
  }
});

test('an action that is not available keeps a clear glyph',async({page})=>{
  await open(page,390);
  await page.locator('#p-brain .add').click();
  const plus=page.locator('#p-brain .stepper [data-action=increase]');
  for(let i=0;i<9;i++)await plus.click();
  await expect(plus).toBeDisabled();
  await expect(plus).toHaveCSS('opacity','1');
  expect(await plus.locator('.moin-icon').evaluate(e=>getComputedStyle(e).backgroundImage)).toContain('disabled');
});

for(const [width,size] of [[320,''],[390,''],[1280,''],[320,'200%'],[390,'200%']] as const)test(`representative pictures are labelled in the basket and the details at ${width}px ${size}`,async({page})=>{
  await open(page,width);
  await page.evaluate(value=>{document.documentElement.style.fontSize=value;},size);
  for(const id of ['leg','brain','boti','boneless-chicken'])await page.locator('#p-'+id+' .add').click();
  await page.getByRole('button',{name:'Review request'}).click();
  const sheet=page.getByRole('dialog',{name:'Your request'});
  await expect(sheet.getByText('Representative image',{exact:true})).toHaveCount(3);
  await expect(sheet.locator('.line[data-product=boti] h3')).toHaveText('Boti set (Stomach and intestines)');
  expect(await sheet.locator('.line:has(.image-note)').evaluateAll(lines=>lines.flatMap(line=>{
    const text=(e:Element)=>{const r=document.createRange();r.selectNodeContents(e);return r.getBoundingClientRect();},note=text(line.querySelector('.image-note')!);
    return [...line.querySelectorAll('h3,.line-art,.stepper,.link-btn,summary')].filter(e=>{
      const r=e.matches('h3')?text(e):e.getBoundingClientRect();
      return r.left<note.right-1&&r.right>note.left+1&&r.top<note.bottom-1&&r.bottom>note.top+1;
    }).map(e=>(line as HTMLElement).dataset.product+' '+e.tagName+'.'+e.className);
  }))).toEqual([]);
  await sheet.getByRole('button',{name:'Close'}).click();
  await page.locator('#p-boti .cut-visual').click();
  const detail=page.getByRole('dialog',{name:'Boti set'});
  await expect(detail.getByText(/^Representative image\./)).toBeVisible();
  await expect(detail.locator('[data-role=detail-local]')).toHaveText('Stomach and intestines');
});
