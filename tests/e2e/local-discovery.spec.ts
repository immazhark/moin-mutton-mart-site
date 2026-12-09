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
    await expect(highlights).toContainText('Halal');
    await expect(highlights).toContainText('Farm fresh daily');
    await expect(highlights).toContainText('Hygienic');
    await expect(highlights).toContainText('Fresh cuts');
    await expect(highlights).toContainText('Free home delivery');
    await expect(highlights).toContainText('4–5 km');
    await expect(highlights).toContainText('Rapido');
    await expect(page.locator('.hero-seal')).toContainText('حلال');
    expect(store).not.toHaveProperty('hasCertification');
    expect(store).not.toHaveProperty('shippingDetails');
    await expect(page.getByText('Is the meat halal?',{exact:true})).toBeVisible();
    await expect(page.getByText('Can I order meat in bulk for a function?',{exact:true})).toBeVisible();
    for(const width of [320,390,768,1280]){
      await page.setViewportSize({width,height:844});
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
    }
    await page.setViewportSize({width:390,height:844});
    await page.evaluate(()=>scrollTo(0,0));
    await expect.poll(()=>page.locator('.market-hero img').evaluate((img:HTMLImageElement)=>img.naturalWidth)).toBeGreaterThan(0);
    await expect(page.locator('.app-search')).toBeHidden();
    const firstCard=page.locator('.product-card').first();
    const cardBounds=await firstCard.boundingBox();
    const bodyBounds=await firstCard.locator('.product-body').boundingBox();
    expect(bodyBounds!.width).toBeGreaterThanOrEqual(cardBounds!.width-20);
    await expect(firstCard.getByRole('heading')).toBeVisible();
    await page.getByRole('link',{name:'Explore cuts',exact:true}).click();
    await expect(page).toHaveURL(/#cut-range$/);
    await expect(page.getByRole('heading',{name:'Choose your cuts'})).toBeInViewport();
    await page.evaluate(()=>scrollTo(0,0));
    console.log('HALAL_HERO_QA_SCREENSHOT '+(await page.screenshot({type:'jpeg',quality:75,animations:'disabled'})).toString('base64'));
    expect(store.openingHoursSpecification).toEqual([{ '@type':'OpeningHoursSpecification', dayOfWeek:['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'], opens:'09:00', closes:'21:00' }]);
    expect(store.address).toMatchObject({streetAddress:'Beside Al Ameen Hotel, Mallepally X Road',postalCode:'500001'});
    expect(store.hasMap).toBe('https://maps.app.goo.gl/pPSioxT4mY2cRuAN9');
    expect(store).not.toHaveProperty('geo');
    await expect(page.getByRole('heading',{name:'Visit the shop'})).toBeVisible();
    await expect(page.getByText('Opening hours: 9 AM – 9 PM daily.',{exact:true})).toBeVisible();
    await expect(page.locator('.visit-address')).toContainText('Beside Al Ameen Hotel, Mallepally X Road');
    await expect(page.locator('.visit-address')).toContainText('500001');
    const maps=page.getByRole('link',{name:'Find us on Google Maps'});
    await expect(maps).toBeVisible();
    await expect(maps).toHaveAttribute('href','https://maps.app.goo.gl/pPSioxT4mY2cRuAN9');
    await expect(page.getByRole('link',{name:'Instagram',exact:true})).toHaveAttribute('href','https://www.instagram.com/moin_mutton_mart/');
    await expect(page.getByRole('heading',{name:'Before you order'})).toBeVisible();
    await expect(page.getByText('How do I know today’s rate?',{exact:true})).toBeVisible();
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

test('halal wordmark is legible in the interactive mobile hero',async({page})=>{
  for(const width of [320,390,768,1280]){
    await page.setViewportSize({width,height:844});
    await page.goto('/');
    await expect(page.getByRole('button',{name:'Add Mutton with bone',exact:true})).toBeEnabled();
    const seal=page.locator('.hero-seal');
    await expect(seal).toBeVisible();
    const box=await seal.boundingBox();
    const hero=await page.locator('.market-hero').boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(width<640?60:80);
    expect(box!.x).toBeGreaterThanOrEqual(hero!.x);
    expect(box!.x+box!.width).toBeLessThanOrEqual(hero!.x+hero!.width+1);
    expect(box!.y+box!.height).toBeLessThanOrEqual(hero!.y+hero!.height);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
    if(width===390)console.log('HALAL_INTERACTIVE_QA_SCREENSHOT '+(await page.screenshot({type:'jpeg',quality:75,animations:'disabled'})).toString('base64'));
  }
});

test('visit actions and native ordering guide stay usable without scripts at narrow and wide widths',async({browser})=>{
  const context=await browser.newContext({javaScriptEnabled:false,reducedMotion:'reduce'});
  try{
    const page=await context.newPage();
    for(const width of [320,390,1280]){
      await page.setViewportSize({width,height:844});
      await page.goto('/');
      const visit=page.getByRole('region',{name:'Visit the shop'});
      const links=visit.getByRole('link');
      await expect(links).toHaveCount(6);
      await expect(visit.getByRole('link',{name:'+91 93470 55856'})).toHaveAttribute('href','tel:+919347055856');
      await expect(visit.getByRole('link',{name:'Review us on Google'})).toHaveAttribute('href','https://g.page/r/CWqhACwWfIT_ECE/review');
      await expect(links.first()).toHaveAccessibleName('Message the shop on WhatsApp');
      await expect(links.first()).toHaveAttribute('href',/^https:\/\/wa\.me\/918143730054/);
      await expect(visit.getByRole('link',{name:'Find us on Google Maps'})).toHaveAttribute('href','https://maps.app.goo.gl/pPSioxT4mY2cRuAN9');
      await expect(visit).toHaveCSS('background-color','rgb(255, 247, 232)');
      await expect(visit.locator('.visit-actions')).toHaveCSS('display','grid');
      const bounds=await Promise.all(await links.all().then(items=>items.map(item=>item.boundingBox())));
      expect(bounds.every(b=>b&&b.height>=44&&b.width>=44)).toBe(true);
      if(width<640)expect(bounds.every(b=>Math.abs(b!.x-bounds[0]!.x)<1)).toBe(true);
      else expect(bounds[1]!.x).toBeGreaterThan(bounds[0]!.x);
      await links.first().focus();
      await page.keyboard.press('Tab');
      await expect(links.nth(1)).toBeFocused();
      const guide=page.getByRole('region',{name:'Before you order'});
      const question=guide.locator('summary').first();
      const answer=guide.locator('details').first().locator('p');
      await expect(answer).not.toBeVisible();
      await question.focus();
      await page.keyboard.press('Enter');
      await expect(answer).toBeVisible();
      await expect(question).toBeFocused();
      expect(await question.evaluate(el=>getComputedStyle(el,'::after').transform)).not.toBe('none');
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
