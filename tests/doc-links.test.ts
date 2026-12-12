import {describe,expect,it} from 'vitest';
import {existsSync,readdirSync,readFileSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';

// Guards the class of defect #113 introduced: a document is deleted and an active
// document still links to it. Only relative Markdown links are checked; historical
// evidence must use a commit-pinned https link instead.
const walk=(dir:string):string[]=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(dir,e.name)):e.name.endsWith('.md')?[join(dir,e.name)]:[]);
const files=[...walk('docs'),'README.md','AGENTS.md','CLAUDE.md'].filter(existsSync);

describe('Markdown links',()=>{
  it('finds the documents',()=>expect(files.length).toBeGreaterThan(10));
  it('every relative link resolves to a file',()=>{
    const broken:string[]=[];
    for(const f of files)for(const m of readFileSync(f,'utf8').matchAll(/\]\(([^)\s#]+)(?:#[^)]*)?\)/g)){
      const link=m[1];
      if(/^[a-z][a-z0-9+.-]*:/i.test(link))continue;
      if(!existsSync(resolve(dirname(f),link)))broken.push(`${f} -> ${link}`);
    }
    expect(broken).toEqual([]);
  });
});
