import {createHash} from 'node:crypto';
import {existsSync,globSync,readFileSync} from 'node:fs';
import {expect,test} from 'vitest';
import {halalLabel,halalNote} from '../src/data/shop';

// Each original Precision SVG is pinned by checksum and must be referenced by the storefront.
test('every Precision icon is pinned, valid standalone artwork and used or archived as a design variant',()=>{
  const folder='src/assets/precision-icons/',listed=readFileSync(folder+'checksums.sha256','utf8').trim().split('\n').map(line=>line.split('  '));
  const files=globSync(folder+'**/*.svg').map(f=>f.replaceAll('\\','/').slice(folder.length)).sort();
  expect(files).toEqual(listed.map(([,file])=>file).sort());
  for(const [sha,file] of listed)expect(createHash('sha256').update(readFileSync(folder+file)).digest('hex'),file).toBe(sha);
  for(const file of files){
    const svg=readFileSync(folder+file,'utf8');
    expect(svg,file).toContain('viewBox="0 0 32 32"');
    expect(svg,file).not.toMatch(/<(image|script|text|linearGradient|radialGradient|foreignObject)\b|href=|url\(/i);
  }
  const source=globSync('src/**/*.{css,astro,ts,tsx}').map(f=>readFileSync(f,'utf8')).join('\n');
  // Transient pointer artwork is retained in the kit, not requested at runtime.
  expect(files.filter(file=>!/(?:hover|pressed)\.svg$/.test(file)&&!source.includes('precision-icons/'+file))).toEqual([]);
  expect(readFileSync('src/styles/icon-states.css','utf8')).not.toMatch(/background-image:[^}]*--moin-(?:hover|pressed|selected-hover|selected-pressed)/);
  const styled=new Set([...source.matchAll(/\[data-moin-icon=([a-z-]+)\]\{/g)].map(([,name])=>name));
  const named=[...source.matchAll(/<CounterGlyph name="([a-z-]+)"/g)].map(([,name])=>name);
  expect(named.filter(name=>!styled.has(name))).toEqual([]);
});

test('WhatsApp and Instagram keep one official shape, in plain black or white only',()=>{
  for(const name of ['whatsapp','instagram']){
    const [light,dark]=['light','dark'].map(theme=>readFileSync(`src/assets/brand-marks/${theme}/${name}.svg`,'utf8'));
    const shape=(svg:string)=>svg.match(/ d="([^"]+)"/)?.[1];
    expect(shape(light)).toBeTruthy();expect(shape(dark)).toBe(shape(light));
    // WhatsApp: "You shouldn't modify any colors in our logos." No shop green, gold or gradient.
    expect(light.match(/#[0-9a-f]+|url/gi)).toEqual(['#000']);expect(dark.match(/#[0-9a-f]+|url/gi)).toEqual(['#fff']);
  }
});

test('the halal mark is the shop’s own: no certifier, number or approval claim',()=>{
  for(const name of ['halal-seal','halal-mark']){
    const svg=readFileSync('public/art/'+name+'.svg','utf8');
    // Outlines only: no live text, script, link or embedded picture.
    expect(svg).not.toMatch(/<(text|script|image|a|foreignObject)\b|href=|url\(/i);
  }
  for(const text of [halalLabel,halalNote])expect(text).not.toMatch(/certif|approved|authority|licen[cs]ed|\d/i);
  expect(existsSync('public/fonts/fraunces-italic.woff2')).toBe(false);
});
