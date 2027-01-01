import {existsSync,readdirSync,readFileSync} from 'node:fs';
import {expect,test} from 'vitest';
import {icons} from '../src/data/icons';
import {halalLabel,halalNote} from '../src/data/shop';

const folder='src/assets/icons/';
test('every vendored icon is used, every used icon is vendored, and the licence is kept',()=>{
  const used=[...new Set(Object.values(icons)),'arrow-left'].sort();
  const files=readdirSync(folder).filter(f=>f.endsWith('.svg')).map(f=>f.slice(0,-4)).sort();
  expect(files).toEqual([...new Set(used)].sort());
  expect(readFileSync(folder+'LICENSE','utf8')).toContain('Copyright (c) 2023 Phosphor Icons');
  expect(readFileSync('THIRD_PARTY_NOTICES.md','utf8')).toContain('@phosphor-icons/core` 2.1.1');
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
