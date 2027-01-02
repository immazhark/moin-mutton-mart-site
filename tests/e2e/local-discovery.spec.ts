import {test,expect} from '@playwright/test';
test('local discovery is static and factual without making previews indexable',async({browser})=>{
  const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});
  try{
    const page=await context.newPage();
    for(const path of ['/','/privacy/','/admin/']){
      const response=await page.goto(path);
      expect(response?.headers()['x-robots-tag']).toBe('noindex, nofollow');
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content','noindex,nofollow');
      if(path!=='/admin/'){
        await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href','https://moinmuttonmart.in'+path);
      }else await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
    }
    await page.goto('/');
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content','https://moinmuttonmart.in/');
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content','https://moinmuttonmart.in/images/logo.png');
    const graph=JSON.parse(await page.locator('script[type="application/ld+json"]').textContent()??'');
    const store=graph['@graph'].find((n:Record<string,unknown>)=>n['@type']==='Store');
    expect(store.telephone).toEqual(['+918143730054','+919347055856']);
    expect(store.paymentAccepted).toBe('Cash, UPI');
    await expect(page).toHaveTitle(/Halal Mutton & Chicken in Mallepally/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content',store.description);
    await expect(page.locator('meta[property="og:description"]')).toHaveAttribute('content',store.description);
    const highlights=page.locator('.shop-promises');
    await expect(highlights).toBeVisible();
    await expect(highlights).toContainText('Farm fresh daily');
    await expect(highlights).toContainText('Hygienic');
    await expect(page.locator('.market-hero')).toContainText('Halal, hand-slaughtered');
    await expect(highlights).toContainText('Free home delivery');
    await expect(highlights).toContainText('4–5 km');
    await expect(highlights).toContainText('Rapido');
    expect(store).not.toHaveProperty('hasCertification');
    expect(store).not.toHaveProperty('shippingDetails');
    await expect(page.getByText('Is the meat halal?',{exact:true})).toBeVisible();
    await expect(page.getByText('Can I request meat for a function?',{exact:true})).toBeVisible();
    for(const width of [320,390,768,1280]){
      await page.setViewportSize({width,height:844});
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
    }
    await page.setViewportSize({width:390,height:844});
    await page.evaluate(()=>scrollTo(0,0));
    await expect(page.locator('.app-search')).toBeHidden();
    const firstCard=page.locator('.product-card').first();
    const cardBounds=await firstCard.boundingBox();
    const bodyBounds=await firstCard.locator('.product-body').boundingBox();
    expect(bodyBounds!.width).toBeGreaterThanOrEqual(cardBounds!.width-20);
    await expect(firstCard.getByRole('heading')).toBeVisible();
    await page.getByRole('link',{name:'Explore Our Cuts',exact:true}).click();
    await expect(page).toHaveURL(/#cut-range$/);
    await expect(page.getByRole('heading',{name:'Choose your cuts'})).toBeInViewport();
    await page.evaluate(()=>scrollTo(0,0));
    console.log('HALAL_HERO_QA_SCREENSHOT '+(await page.screenshot({type:'jpeg',quality:75,animations:'disabled'})).toString('base64'));
    expect(store.openingHoursSpecification).toEqual([{ '@type':'OpeningHoursSpecification', dayOfWeek:['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'], opens:'09:00', closes:'21:00' }]);
    expect(store.address).toMatchObject({streetAddress:'Beside Al Ameen Hotel, Mallepally X Road',postalCode:'500001'});
    expect(store.hasMap).toBe('https://maps.app.goo.gl/pPSioxT4mY2cRuAN9');
    expect(store).not.toHaveProperty('geo');
    await expect(page.getByRole('heading',{name:'Visit the shop'})).toBeVisible();
    await expect(page.getByText(/^\s*Opening hours: 9 AM – 9 PM daily\. /)).toBeVisible();
    await expect(page.locator('.visit-address')).toContainText('Beside Al Ameen Hotel, Mallepally X Road');
    await expect(page.locator('.visit-address')).toContainText('500001');
    const maps=page.getByRole('link',{name:'Get directions'}).first();
    await expect(maps).toBeVisible();
    await expect(maps).toHaveAttribute('href','https://maps.app.goo.gl/pPSioxT4mY2cRuAN9');
    await expect(page.locator('.visit-band').getByRole('link',{name:'Instagram'})).toHaveAttribute('href','https://www.instagram.com/moin_mutton_mart/');
    await expect(page.getByRole('heading',{name:'Before you order'})).toBeVisible();
    await expect(page.getByText('How can I check today’s rate?',{exact:true})).toBeVisible();
    const robots=await page.request.get('/robots.txt');
    expect(robots.ok()).toBe(true);
    expect(await robots.text()).not.toMatch(/Disallow:\s*\//i);
    expect(await robots.text()).not.toMatch(/Sitemap:/i);
    const sitemap=await page.request.get('/sitemap.xml');
    expect(sitemap.ok()).toBe(true);
    expect(sitemap.headers()['x-robots-tag']).toBe('noindex, nofollow');
    expect(await sitemap.text()).toContain('<loc>https://moinmuttonmart.in/</loc>');
    expect(await sitemap.text()).not.toContain('/admin');
    expect(await sitemap.text()).not.toContain('pages.dev');
  }finally{await context.close();}
});

test('hero states halal and stays inside the viewport at every width',async({page})=>{
  for(const width of [320,390,768,1280]){
    await page.setViewportSize({width,height:844});
    await page.goto('/');
    await expect(page.getByRole('button',{name:'Add Mutton with bone',exact:true})).toBeEnabled();
    await expect(page.locator('.market-hero').getByRole('heading',{name:'Fresh Halal Cuts for Your Kitchen'})).toBeVisible();
    if(width>=640)await expect(page.locator('.hero-lede')).toContainText('halal');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  }
});

for(const [time,state,title,detail] of [['10:00','open','Open now','Until 9 PM'],['20:30','soon','Closing in 30 min','Until 9 PM'],['22:00','closed','Closed now','Opens at 9 AM']] as const)test('the door sign says what the shop is at '+time,async({page})=>{
  await page.clock.setFixedTime(new Date('2027-01-04T'+time+':00+05:30'));
  for(const width of [390,1280]){
    await page.setViewportSize({width,height:844});
    await page.goto('/');
    const sign=page.locator('.status-pill');
    await expect(sign).toHaveAttribute('data-state',state);
    await expect(sign).toBeVisible();
    await expect(sign.locator('strong')).toHaveText(title);
    await expect(sign.locator('small')).toHaveText(detail);
  }
});

test('visit actions and native ordering guide stay usable without scripts at narrow and wide widths',async({browser,browserName})=>{
  const context=await browser.newContext({javaScriptEnabled:false,reducedMotion:'reduce'});
  try{
    const page=await context.newPage();
    for(const width of [320,390,1280]){
      await page.setViewportSize({width,height:844});
      await page.goto('/');
      const visit=page.getByRole('region',{name:'Visit the shop'});
      const links=visit.getByRole('link');
      await expect(links).toHaveCount(7);
      await expect(visit.getByRole('link',{name:'+91 93470 55856'})).toHaveAttribute('href','tel:+919347055856');
      await expect(visit.getByRole('link',{name:'Leave a review'})).toHaveAttribute('href','https://g.page/r/CWqhACwWfIT_ECE/review');
      await expect(links.first()).toHaveAccessibleName(/^Message the shop on WhatsApp/);
      await expect(links.first()).toHaveAttribute('href',/^https:\/\/wa\.me\/918143730054/);
      await expect(visit.getByRole('link',{name:'Get directions'})).toHaveAttribute('href','https://maps.app.goo.gl/pPSioxT4mY2cRuAN9');
      await expect(visit).toHaveCSS('background-color','rgb(255, 253, 249)');
      await expect(visit.locator('.visit-actions')).toHaveCSS('display','grid');
      const bounds=await Promise.all(await links.all().then(items=>items.map(item=>item.boundingBox())));
      // Firefox reports 44 px as 43.99998: compare to 0.01 px.
      const px=(n:number)=>Math.round(n*100)/100;
      expect(bounds.every(b=>b&&px(b.height)>=44&&px(b.width)>=44)).toBe(true);
      if(width<640)expect(bounds.slice(0,3).every(b=>Math.abs(b!.x-bounds[0]!.x)<1)).toBe(true);
      else expect(bounds[2]!.x).toBeGreaterThan(bounds[1]!.x);
      await links.first().focus();
      // Safari's default setting skips links on Tab.
      if(browserName!=='webkit'){await page.keyboard.press('Tab');await expect(links.nth(1)).toBeFocused();}
      const guide=page.getByRole('region',{name:'Before you order'});
      const question=guide.locator('summary').first();
      const answer=guide.locator('details').first().locator('p');
      await expect(answer).not.toBeVisible();
      await question.focus();
      await page.keyboard.press('Enter');
      await expect(answer).toBeVisible();
      await expect(question).toBeFocused();
      // Open shows the up chevron, closed the down chevron.
      expect(await question.evaluate(el=>getComputedStyle(el,'::after').backgroundImage)).not.toBe(await visit.page().locator('.order-guide details:not([open]) summary').last().evaluate(el=>getComputedStyle(el,'::after').backgroundImage));
      await page.keyboard.press('Space');
      await expect(answer).not.toBeVisible();
      await expect(question).toBeFocused();
      expect((await question.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
      if(width!==320){
        console.log('MOIN_VISIT_'+width+' '+(await visit.screenshot({type:'jpeg',quality:70,animations:'disabled'})).toString('base64'));
        await page.keyboard.press('Enter');
        console.log('MOIN_GUIDE_'+width+' '+(await guide.screenshot({type:'jpeg',quality:70,animations:'disabled'})).toString('base64'));
      }
    }
  }finally{await context.close();}
});
