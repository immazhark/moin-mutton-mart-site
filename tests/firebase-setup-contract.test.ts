import {readFileSync,readdirSync} from 'node:fs';
import {describe,it,expect} from 'vitest';
import {products} from '../src/data/products';
import {parseCatalogue} from '../src/lib/catalogue/contract';
import {validatePublicConfig} from '../src/lib/catalogue/public-config';

// Pins the facts that docs/release/MANUAL-OPS-CHECKPOINT-002.md relies on.
// If one fails, re-read that document before changing the test.
const read=(path:string)=>readFileSync(new URL('../'+path,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const rules=read('firebase/firestore.rules');
const files=(dir:string):string[]=>readdirSync(new URL('../'+dir,import.meta.url),{withFileTypes:true})
  .flatMap(e=>e.isDirectory()?files(dir+'/'+e.name):[dir+'/'+e.name]);

describe('initial database setup contract',()=>{
  it('the documented closed seed document parses and keeps every product off sale',()=>{
    const t=1_000_000;
    const offer={enabled:false,pricePaise:null,priceVisibility:'ask',availability:'ask',stockQuantity:null,priceUpdatedAt:t,availabilityUpdatedAt:t};
    const seed={schemaVersion:1,revision:1,updatedAt:t,operationId:'bootstrap-2026-12-09',acceptingRequests:false,showPrices:false,
      offers:Object.fromEntries(products.map(p=>[p.id,{...offer}]))};
    const catalogue=parseCatalogue(seed,products);
    expect(catalogue.revision).toBe(1);
    // Closed state: no request can be accepted and no offer is on sale until the owner saves.
    expect(catalogue.acceptingRequests).toBe(false);
    expect(Object.values(catalogue.offers).every(o=>!o.enabled&&o.pricePaise===null)).toBe(true);
  });
  it('Rules cannot create the catalogue or a membership; both come from the trusted console',()=>{
    const block=(name:string)=>rules.slice(rules.indexOf('match '+name+' {'),rules.indexOf('match ',rules.indexOf('match '+name+' {')+10));
    expect(block('/public/catalogue')).not.toMatch(/allow (create|write)/);
    expect(block('/admins/{uid}')).toMatch(/allow get: if request\.auth != null && request\.auth\.uid == uid;/);
    expect(block('/admins/{uid}')).not.toMatch(/allow (create|update|write|list)/);
    expect(rules).toMatch(/match \/\{document=\*\*\} \{\s+allow read, write: if false;/);
  });
});

describe('environment isolation',()=>{
  it('production project and host only work together; localhost never reaches production',()=>{
    const base={apiKey:'k',appId:'a'};
    const prod={...base,projectId:'moin-mutton-mart',authDomain:'moin-mutton-mart.firebaseapp.com',allowedHost:'moinmuttonmart.in'};
    expect(validatePublicConfig(prod,'moinmuttonmart.in')).not.toBeNull();
    expect(validatePublicConfig({...prod,allowedHost:'localhost'},'localhost')).toBeNull();
    expect(validatePublicConfig({...prod,allowedHost:'127.0.0.1'},'127.0.0.1')).toBeNull();
    expect(validatePublicConfig({...prod,allowedHost:'x.pages.dev'},'x.pages.dev')).toBeNull();
  });
  it('the environment variable contract matches .env.example exactly',()=>{
    const example=[...read('.env.example').matchAll(/^(PUBLIC_FIREBASE_[A-Z_]+)=/gm)].map(m=>m[1]).sort();
    const used=[...read('src/lib/catalogue/public-config.ts').matchAll(/import\.meta\.env\.(PUBLIC_FIREBASE_[A-Z_]+)/g)].map(m=>m[1]).sort();
    expect(example).toEqual(used);
    expect(example).toHaveLength(5);
  });
});

describe('API key surface',()=>{
  it('the app imports only firebase/app, firebase/auth and firebase/firestore (three keyed APIs)',()=>{
    const modules=new Set(files('src').filter(f=>/\.(ts|tsx|astro)$/.test(f))
      .flatMap(f=>[...read(f).matchAll(/from ['"](firebase\/[a-z-]+)['"]|import\(['"](firebase\/[a-z-]+)['"]\)/g)].map(m=>m[1]??m[2])));
    expect([...modules].sort()).toEqual(['firebase/app','firebase/auth','firebase/firestore']);
  });
  it('referrer restriction stays unrecommended while every request omits the Referer header',()=>{
    expect(read('public/_headers')).toMatch(/^\s+Referrer-Policy: no-referrer$/m);
    expect(read('src/lib/catalogue/public-read.ts')).toContain("referrerPolicy:'no-referrer'");
  });
});
