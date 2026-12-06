import {readFileSync} from 'node:fs';
import {describe,it,expect} from 'vitest';

const read=(path:string)=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const ordinary=read('public/_headers');
const review=read('docs/release/indexing-headers-review.txt');
const noindex='<meta name="robots" content="noindex,nofollow"';
const home=read('src/pages/index.astro');
const routes=review.split(/\r?\n/).filter(line=>line&&!line.startsWith('#')&&!/^\s/.test(line));
const operations=review.split(/\r?\n/).filter(line=>/^\s/.test(line)).map(line=>line.trim());

// Limited offline model of the two exact absolute-host detach rules only.
// This is deliberately not a simulator of arbitrary Cloudflare header rules.
function reviewedNoindex(url:string):boolean{
  const target=new URL(url);
  return !routes.some(rule=>{
    const candidate=new URL(rule);
    // Pages matches absolute rules by hostname/path, not port or protocol.
    return candidate.hostname===target.hostname&&candidate.pathname===target.pathname;
  });
}

describe('offline indexing release review, never activated by a normal build',()=>{
  it('preserves the current wildcard hold and all document meta holds',()=>{
    expect(ordinary.replace(/\r\n/g,'\n')).toContain('/*\n');
    expect(ordinary.match(/X-Robots-Tag: noindex, nofollow/g)).toHaveLength(1);
    expect(ordinary).not.toContain('! X-Robots-Tag');
    for(const path of ['src/pages/index.astro','src/pages/admin/index.astro','src/pages/privacy.astro','src/pages/404.astro']){
      expect(read(path),path).toContain(noindex);
    }
    expect(read('public/robots.txt')).not.toMatch(/^Sitemap:/im);
    expect(read('astro.config.mjs')).not.toContain('indexing-headers-review');
  });
  it('limits the review-only detachment to the exact canonical home and sitemap',()=>{
    expect(routes).toEqual(['https://moinmuttonmart.in/','https://moinmuttonmart.in/sitemap.xml']);
    expect(operations).toEqual(['! X-Robots-Tag','! X-Robots-Tag']);
    expect(reviewedNoindex('https://moinmuttonmart.in/')).toBe(false);
    expect(reviewedNoindex('https://moinmuttonmart.in/sitemap.xml')).toBe(false);
    for(const host of ['moinmuttonmart.in','moin-mutton-mart-site.pages.dev','candidate.moin-mutton-mart-site.pages.dev','www.moinmuttonmart.in','moinmuttonmart.in.example.invalid']){
      for(const path of ['/admin','/admin/','/admin/index.html','/privacy/','/privacy/index.html','/404.html','/index.html','/missing/','/robots.txt','/_astro/test.js']){
        expect(reviewedNoindex('https://'+host+path),host+path).toBe(true);
      }
      if(host!=='moinmuttonmart.in')for(const path of ['/','/sitemap.xml'])expect(reviewedNoindex('https://'+host+path)).toBe(true);
    }
    // Host matching is not an HTTPS control; separately verify TLS/redirect.
    expect(reviewedNoindex('http://moinmuttonmart.in/')).toBe(false);
  });
  it('models the single separately approved homepage meta edit without writing any file',()=>{
    expect(home.split(noindex)).toHaveLength(2);
    const reviewedHome=home.replace(noindex,'<meta name="robots" content="index,follow"');
    expect(reviewedHome).not.toContain(noindex);
    expect(reviewedHome).toContain('<meta name="robots" content="index,follow"');
    expect(reviewedHome.replace('<meta name="robots" content="index,follow"',noindex)).toBe(home);
    expect(read('public/_headers')).toBe(ordinary);
    expect(read('src/pages/index.astro')).toBe(home);
  });
});
