import {test,expect} from '@playwright/test';
test('preview headers protect documents, preserve cache separation and enforce structural CSP while staging resource restrictions',async({page,request})=>{
  for(const path of ['/','/index.html','/cuts/','/cuts/index.html','/privacy/','/privacy/index.html','/admin/','/admin/index.html']){
    const response=await request.get(path);
    expect(response.ok()).toBe(true);
    const h=response.headers();
    expect(h['x-content-type-options']).toBe('nosniff');
    expect(h['x-frame-options']).toBe('DENY');
    expect(h['referrer-policy']).toBe('no-referrer');
    expect(h['permissions-policy']).toContain('camera=()');
    expect(h['x-robots-tag']).toBe('noindex, nofollow');
    const structural="base-uri 'none'; object-src 'none'; frame-ancestors 'none'";
    const storefront="script-src 'self'; script-src-attr 'none'; form-action 'self'; frame-src 'none'; worker-src 'none'; connect-src 'self' https://firestore.googleapis.com; img-src 'self'; font-src 'self'; media-src 'none'; manifest-src 'self'; style-src 'self'; style-src-attr 'none'";
    const privacy="default-src 'none'; script-src 'self'; script-src-attr 'none'; style-src 'self'; style-src-attr 'none'; img-src 'self'; font-src 'self'; connect-src 'none'; form-action 'none'; frame-src 'none'; worker-src 'none'; manifest-src 'none'";
    const cuts="default-src 'none'; style-src 'self'; style-src-attr 'none'; img-src 'self'; font-src 'self'; form-action 'none'";
    const expected=path.startsWith('/cuts/')?structural+', '+cuts:path==='/'||path==='/index.html'?structural+', '+storefront:path.startsWith('/privacy/')?structural+', '+privacy:path.startsWith('/admin/')?structural+", script-src-attr 'none'; form-action 'self'":structural;
    expect(h['content-security-policy']).toBe(expected);
    expect(h['content-security-policy']).not.toContain("'unsafe-inline'");
    expect(h['content-security-policy-report-only']).toContain("script-src 'self'");
    expect(h['content-security-policy-report-only']).not.toContain("'unsafe-inline'");
    // The owner shell keeps the default so the Google sign-in popup can report back to its opener.
    expect(h['cross-origin-opener-policy']).toBe(path.startsWith('/admin')?undefined:'same-origin');
    if(path.startsWith('/admin'))expect(h['cache-control']).toBe('no-store');
  }
  const response=await page.goto('/');
  expect(response?.ok()).toBe(true);
  await expect(page.getByRole('button',{name:'Add Mutton with bone',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Add Mutton with bone',exact:true}).click();
  await page.getByRole('button',{name:'Review request'}).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.evaluate(()=>{
    document.addEventListener('securitypolicyviolation',event=>{
      if(event.disposition==='report'&&event.effectiveDirective.startsWith('script-src'))document.documentElement.dataset.qaCspReport='yes';
      if(event.disposition==='enforce'&&event.effectiveDirective.startsWith('script-src'))document.documentElement.dataset.qaCspEnforce='yes';
    });
    const script=document.createElement('script');
    script.textContent="document.documentElement.dataset.qaCspRan='yes'";
    document.head.append(script);
  });
  await expect(page.locator('html')).not.toHaveAttribute('data-qa-csp-ran','yes');
  await expect(page.locator('html')).toHaveAttribute('data-qa-csp-report','yes');
  await expect(page.locator('html')).toHaveAttribute('data-qa-csp-enforce','yes');
  const script=await page.locator('script[src*="/_astro/"],astro-island[component-url]').first().evaluate(el=>el.getAttribute('src')??el.getAttribute('component-url'));
  expect(script).toBeTruthy();
  const asset=await request.get(script!);
  expect(asset.ok()).toBe(true);
  expect(asset.headers()['cache-control']).toBe('public, max-age=31536000, immutable');
  expect((await request.get('/_headers')).status()).toBe(404);
});

test('structural CSP blocks base injection and object embedding without breaking the counter',async({page})=>{
  await page.goto('/');
  const original=await page.evaluate(()=>document.baseURI);
  await page.evaluate(()=>{
    document.addEventListener('securitypolicyviolation',event=>{
      if(event.disposition==='enforce'&&event.effectiveDirective==='base-uri')document.documentElement.dataset.qaBaseBlocked='yes';
      if(event.disposition==='enforce'&&event.effectiveDirective==='object-src')document.documentElement.dataset.qaObjectBlocked='yes';
    });
    const base=document.createElement('base');base.href='/unexpected-base/';document.head.append(base);
    const object=document.createElement('object');object.data='/privacy/';document.body.append(object);
  });
  await expect(page.locator('html')).toHaveAttribute('data-qa-base-blocked','yes');
  await expect(page.locator('html')).toHaveAttribute('data-qa-object-blocked','yes');
  expect(await page.evaluate(()=>document.baseURI)).toBe(original);
  await page.getByRole('button',{name:'Add Mutton with bone',exact:true}).click();
  await page.getByRole('button',{name:'Review request'}).click();
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('storefront blocks injected event handlers and foreign scripts while keeping native ordering usable',async({page})=>{
  let foreignRequests=0;
  // A local synthetic success response exposes a CSP bypass rather than
  // making a network failure look like successful policy enforcement.
  await page.route('https://example.invalid/**',route=>{
    foreignRequests++;
    return route.fulfill({status:200,contentType:'application/javascript',body:"document.documentElement.dataset.qaForeignRan='yes'"});
  });
  await page.goto('/');
  await page.evaluate(()=>{
    document.addEventListener('securitypolicyviolation',event=>{
      if(event.disposition!=='enforce')return;
      if(event.effectiveDirective==='script-src-attr')document.documentElement.dataset.qaHandlerBlocked='yes';
      if(event.effectiveDirective.startsWith('script-src')&&event.blockedURI.startsWith('https://example.invalid'))document.documentElement.dataset.qaForeignBlocked='yes';
      console.log('QA_CSP_ENFORCED',event.effectiveDirective,event.blockedURI);
    },true);
    const button=document.createElement('button');
    button.id='qa-handler-probe';button.textContent='Security probe';
    button.setAttribute('onclick',"document.documentElement.dataset.qaHandlerRan='yes'");
    document.body.prepend(button);
  });
  await page.getByRole('button',{name:'Security probe',exact:true}).click();
  await expect(page.locator('html')).toHaveAttribute('data-qa-handler-blocked','yes');
  await expect(page.locator('html')).not.toHaveAttribute('data-qa-handler-ran','yes');
  await page.evaluate(()=>{
    document.getElementById('qa-handler-probe')?.remove();
    const script=document.createElement('script');
    script.id='qa-script-probe';script.src='https://example.invalid/probe.js';
    script.addEventListener('error',()=>{document.documentElement.dataset.qaScriptError='yes';},{once:true});
    document.head.append(script);
  });
  await expect(page.locator('html')).toHaveAttribute('data-qa-script-error','yes');
  await expect(page.locator('html')).toHaveAttribute('data-qa-foreign-blocked','yes');
  await expect(page.locator('html')).not.toHaveAttribute('data-qa-foreign-ran','yes');
  expect(foreignRequests).toBe(0);
  await page.evaluate(()=>document.getElementById('qa-script-probe')?.remove());
  await page.getByRole('button',{name:'Add Mutton with bone',exact:true}).click();
  await page.getByRole('button',{name:'Review request'}).click();
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('storefront CSP rejects external form navigation before any request leaves the browser',async({page})=>{
  let foreignRequests=0;
  await page.route('https://example.invalid/**',route=>{
    foreignRequests++;
    return route.fulfill({status:200,contentType:'text/html',body:'Unexpected form submission'});
  });
  const evidence:string[]=[];
  const record=(message:string)=>{
    if(/form-action/i.test(message)&&/example\.invalid/i.test(message)&&/block|refus/i.test(message)&&!/report.only/i.test(message))evidence.push(message);
  };
  page.on('console',message=>record(message.text()));
  // Chromium browser-process security messages can survive a failed navigation
  // even when an in-document violation event cannot be delivered.
  const cdp=await page.context().newCDPSession(page);
  cdp.on('Log.entryAdded',({entry})=>record(entry.text));
  await cdp.send('Log.enable');
  try{
    await page.goto('/');
    await page.evaluate(()=>{
      const form=document.createElement('form');form.action='https://example.invalid/probe';form.method='post';
      const submit=document.createElement('button');submit.type='submit';submit.textContent='Submit security probe';
      form.append(submit);document.body.prepend(form);
    });
    await page.getByRole('button',{name:'Submit security probe'}).click({noWaitAfter:true});
    await expect.poll(()=>evidence.length,{message:'Browser must report enforced form-action blocking'}).toBeGreaterThan(0);
    expect(foreignRequests).toBe(0);
  }finally{await cdp.detach();}
});

test('storefront resource policy blocks third-party fetch and image requests without breaking same-origin assets',async({page})=>{
  const requests:string[]=[];
  await page.route('https://example.invalid/**',route=>{
    requests.push(route.request().url());
    return route.fulfill({status:200,contentType:'text/plain',body:'unexpected request',headers:{'access-control-allow-origin':'*'}});
  });
  await page.goto('/');
  const result=await page.evaluate(async()=>{
    const violations:string[]=[];
    document.addEventListener('securitypolicyviolation',event=>{
      if(event.disposition==='enforce'&&event.blockedURI.startsWith('https://example.invalid'))violations.push(event.effectiveDirective);
    });
    const image=document.createElement('img');image.alt='Synthetic security probe';
    document.body.append(image);
    const failure=new Promise<boolean>(resolve=>{
      image.addEventListener('error',()=>resolve(true),{once:true});
      image.addEventListener('load',()=>resolve(false),{once:true});
      image.src='https://example.invalid/pixel.png';
    });
    const rejected=await fetch('https://example.invalid/read').then(()=>false,()=>true);
    const imageFailed=await failure;
    // Allow violation event dispatch, without depending on a fixed long sleep.
    for(let i=0;i<30&&violations.length<2;i++)await new Promise(resolve=>setTimeout(resolve,10));
    image.remove();
    return {rejected,imageFailed,violations,local:(await fetch('/robots.txt')).ok};
  });
  expect(result.rejected).toBe(true);
  expect(result.imageFailed).toBe(true);
  expect(result.violations).toEqual(expect.arrayContaining(['connect-src','img-src']));
  expect(result.local).toBe(true);
  expect(requests).toEqual([]);
  await expect(page.getByRole('heading',{name:'Fresh Halal Cuts for Your Kitchen'})).toBeVisible();
  await page.getByRole('button',{name:'Add Mutton with bone',exact:true}).click();
  await page.getByRole('button',{name:'Review request'}).click();
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('storefront blocks injected CSS while preserving trusted styles and dynamic dock sizing',async({page})=>{
  const foreign:string[]=[];
  await page.route('https://example.invalid/**',route=>{foreign.push(route.request().url());return route.fulfill({contentType:'text/css',body:'#qa-css-probe{color:red!important}'});});
  await page.goto('/');
  await page.evaluate(()=>{
    document.addEventListener('securitypolicyviolation',event=>{
      if(event.disposition!=='enforce')return;
      if(event.effectiveDirective==='style-src-attr')document.documentElement.dataset.qaCssAttr='blocked';
      if(event.effectiveDirective==='style-src-elem'&&event.blockedURI==='inline')document.documentElement.dataset.qaCssInline='blocked';
      if(event.effectiveDirective==='style-src-elem'&&event.blockedURI.startsWith('https://example.invalid'))document.documentElement.dataset.qaCssForeign='blocked';
    });
    const probe=document.createElement('p');probe.id='qa-css-probe';probe.textContent='CSS probe';document.body.append(probe);
    probe.setAttribute('style','color:rgb(255,0,0)');
    const style=document.createElement('style');style.textContent='#qa-css-probe{color:rgb(255,0,0)!important}';document.head.append(style);
    const link=document.createElement('link');link.rel='stylesheet';link.href='https://example.invalid/probe.css';document.head.append(link);
  });
  for(const name of ['attr','inline','foreign'])await expect(page.locator('html')).toHaveAttribute('data-qa-css-'+name,'blocked');
  await expect(page.locator('#qa-css-probe')).not.toHaveCSS('color','rgb(255, 0, 0)');
  expect(foreign).toEqual([]);
  await page.getByRole('button',{name:'Add Mutton with bone',exact:true}).click();
  await expect.poll(()=>page.evaluate(()=>parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--app-bottom-height')))).toBeGreaterThan(0);
  await page.getByRole('button',{name:'Review request'}).click();
  await expect(page.getByRole('dialog')).toHaveCSS('background-color','rgb(255, 244, 225)');
});


test('owner shell blocks injected inline event handlers without restricting provider scripts or frames',async({page})=>{
  await page.goto('/admin/');
  await expect(page.getByRole('heading',{name:'Owner access is not connected'})).toBeVisible();
  await page.evaluate(()=>{
    document.addEventListener('securitypolicyviolation',event=>{
      if(event.disposition==='enforce'&&event.effectiveDirective==='script-src-attr')document.documentElement.dataset.qaOwnerHandlerBlocked='yes';
    });
    const button=document.createElement('button');
    button.textContent='Owner security probe';
    button.setAttribute('onclick',"document.documentElement.dataset.qaOwnerHandlerRan='yes'");
    document.body.prepend(button);
  });
  await page.getByRole('button',{name:'Owner security probe',exact:true}).click();
  await expect(page.locator('html')).not.toHaveAttribute('data-qa-owner-handler-ran','yes');
  await expect(page.locator('html')).toHaveAttribute('data-qa-owner-handler-blocked','yes');
});

test('owner shell blocks cross-origin form submission before any request',async({page})=>{
  let requests=0;
  await page.route('https://example.invalid/**',route=>{
    requests++;
    return route.fulfill({status:200,contentType:'text/html',body:'Unexpected form submission'});
  });
  const evidence:string[]=[];
  const record=(message:string)=>{
    if(/form-action/i.test(message)&&/example\.invalid/i.test(message)&&/block|refus/i.test(message)&&!/report.only/i.test(message))evidence.push(message);
  };
  page.on('console',message=>record(message.text()));
  const cdp=await page.context().newCDPSession(page);
  cdp.on('Log.entryAdded',({entry})=>record(entry.text));
  await cdp.send('Log.enable');
  try{
    await page.goto('/admin/');
    await page.evaluate(()=>{
      const form=document.createElement('form');form.action='https://example.invalid/probe';form.method='post';
      const button=document.createElement('button');button.type='submit';button.textContent='Submit owner security probe';
      form.append(button);document.body.prepend(form);
    });
    await page.getByRole('button',{name:'Submit owner security probe'}).click({noWaitAfter:true});
    await expect.poll(()=>evidence.length,{message:'Enforced owner form-action violation required'}).toBeGreaterThan(0);
    expect(requests).toBe(0);
  }finally{await cdp.detach();}
});
