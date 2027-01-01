import {readFileSync} from 'node:fs';
import {expect,test} from 'vitest';

// MMM-UI-RC-01, SPC-01: one spacing scale. 1 and 2 px are optical: borders, badges and icon padding.
const scale=new Set([0,1,2,4,8,12,16,24,32,48,64]);
// Reserved room for a line under the picture (16 + 12); room for a fixed action (48 + 32); text clear of Remove (96 + 8).
const reserved=new Set([28,80]);
test('storefront spacing stays on the scale',()=>{
  const off=['global','dialogs','atlas'].flatMap(name=>{
    const css=readFileSync('src/styles/'+name+'.css','utf8').replace(/\/\*[\s\S]*?\*\//g,'');
    return [...css.matchAll(/(?:^|[;{\s])((?:margin|padding|gap|row-gap|column-gap)(?:-[a-z-]+)?):([^;}]+)/g)].flatMap(([,property,value])=>
      // A calc() or max() combines the page gutter or the safe area with a scale value.
      [...value.replace(/(?:calc|max|min|clamp)\((?:[^()]|\([^()]*\))*\)/g,'').matchAll(/(-?[\d.]+)(px|rem)/g)]
        .map(([,n,unit])=>Math.abs(Number(n))*(unit==='rem'?16:1)).filter(px=>!scale.has(px)&&!reserved.has(px)).map(px=>name+' '+property+':'+value+' ('+px+'px)'));
  });
  expect(off).toEqual([]);
});
