import {expect,type Page} from '@playwright/test';
import {gzipSync} from 'node:zlib';

/** Browser-observed local resources, gzipped independently at level 9.
 * Not a claim about CDN transfer, timing, Lighthouse, or physical devices. */
export async function measureCounter(page:Page){
  const resources=await page.evaluate(()=>({
    urls:[...new Set(performance.getEntriesByType('resource').map(e=>e.name))],
    inlineJS:[...document.querySelectorAll('script:not([src])')].map(e=>e.textContent??''),
    inlineCSS:[...document.querySelectorAll('style')].map(e=>e.textContent??''),
    hero:(document.querySelector('.market-hero img') as HTMLImageElement|null)?.currentSrc??'',
    logo:(document.querySelector('.brand img') as HTMLImageElement|null)?.currentSrc??'',
  }));
  const origin=new URL(page.url()).origin;
  const gz=(v:Buffer|string)=>gzipSync(v,{level:9}).byteLength;
  let js=resources.inlineJS.reduce((sum,x)=>sum+gz(x),0);
  let css=resources.inlineCSS.reduce((sum,x)=>sum+gz(x),0);
  let rawCssBytes=resources.inlineCSS.reduce((sum,x)=>sum+Buffer.byteLength(x),0);
  const inlineCssBytes=resources.inlineCSS.reduce((sum,x)=>sum+Buffer.byteLength(x),0);
  const html=await page.request.get(page.url());
  const htmlBody=await html.body();
  const htmlBytes=htmlBody.byteLength;
  let firstView=gz(htmlBody);
  let logoBytes=0;
  const heroInline=resources.hero.startsWith('data:image/webp;base64,');
  let heroBytes=heroInline?Buffer.from(resources.hero.slice('data:image/webp;base64,'.length),'base64').byteLength:0;
  // The embedded image is already counted in compressed HTML. Keep its own
  // decoded byte budget without double-counting it as a network transfer.
  if(heroInline)expect(heroBytes).toBeLessThanOrEqual(4096);
  const assets:{file:string;bytes:number;gzip:number}[]=[];
  for(const name of resources.urls){
    const url=new URL(name);
    if(url.origin!==origin)continue; // never re-fetch live data just to measure it
    const response=await page.request.get(url.href);
    expect(response.ok()).toBe(true);
    const body=await response.body();
    const extension=url.pathname.split('.').pop();
    const compressed=['js','mjs','css','svg','json'].includes(extension??'')?gz(body):body.byteLength;
    firstView+=compressed;
    if(extension==='js'||extension==='mjs'){
      js+=compressed;
      expect(body.toString()).not.toMatch(/@firebase\/firestore|WebChannelConnection|FirestoreClient|firebase\/auth/);
    }
    if(extension==='css'){css+=compressed;rawCssBytes+=body.byteLength;}
    if(name===resources.logo)logoBytes=body.byteLength;
    if(name===resources.hero)heroBytes=body.byteLength;
    assets.push({file:url.pathname,bytes:body.byteLength,gzip:compressed});
  }
  const result={htmlBytes,rawCssBytes,heroInline,jsGzipBytes:js,cssGzipBytes:css,inlineCssBytes,firstViewStaticEstimateBytes:firstView,logoBytes,heroBytes,assets};
  console.log('COUNTER_PAYLOAD '+JSON.stringify(result));
  // Raw initial HTML size guard for the repeated-icon optimization.
  expect(htmlBytes).toBeLessThanOrEqual(64000);
  expect(heroBytes).toBeGreaterThan(0);
  expect(heroBytes).toBeLessThanOrEqual(90000);
  expect(logoBytes).toBeGreaterThan(0);
  expect(logoBytes).toBeLessThanOrEqual(90000);
  expect(inlineCssBytes).toBeLessThanOrEqual(14000);
  expect(css).toBeLessThanOrEqual(60000);
  // Baseline emitted 58,049 raw CSS bytes before conservative cascade consolidation.
  expect(rawCssBytes).toBeLessThanOrEqual(55000);
  expect(firstView).toBeLessThanOrEqual(500000);
  expect(js).toBeLessThanOrEqual(60000);
  return result;
}
