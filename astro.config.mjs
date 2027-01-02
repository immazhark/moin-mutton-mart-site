import {defineConfig} from 'astro/config';
import react from '@astrojs/react';
import {readFile,writeFile,stat} from 'node:fs/promises';

// Build-time only: use the exact fingerprinted styles already required by
// the static homepage. Never guess hashes, preload deferred dialogs, or
// change the actual stylesheet links, module scheduling or CSP.
const storefrontPreload={
  name:'moin-storefront-preload',
  hooks:{
    'astro:build:done':async({dir})=>{
      const html=await readFile(new URL('index.html',dir),'utf8');
      const head=html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1];
      if(!head)throw Error('Missing generated storefront head');
      const styles=[];
      for(const [tag] of head.matchAll(/<link\b[^>]*>/gi)){
        const attr=name=>tag.match(new RegExp('\\s'+name+'=(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))','i'))?.slice(1).find(value=>value!==undefined);
        if(attr('rel')!=='stylesheet')continue;
        const href=attr('href');
        if(!href||!/^\/_astro\/[A-Za-z0-9_.-]+\.css$/.test(href)||href.includes('..')||attr('media')||attr('crossorigin')!==undefined||attr('integrity')!==undefined)throw Error('Unexpected initial storefront stylesheet');
        if(!(await stat(new URL(href.slice(1),dir))).isFile())throw Error('Missing generated storefront stylesheet');
        if(!styles.includes(href))styles.push(href);
      }
      if(!styles.length||styles.length>3)throw Error('Unexpected storefront stylesheet count');
      const target=new URL('_headers',dir);
      const headers=(await readFile(target,'utf8')).replaceAll('\r\n','\n'); // tolerate CRLF checkouts on Windows
      const marker='  Link: </fonts/fraunces.woff2>; rel=preload; as=font; type="font/woff2"; crossorigin';
      const routes=['/','/index.html'];
      if(headers.split(marker).length!==routes.length+1||routes.some(route=>!headers.includes('\n'+route+'\n  Cache-Control: public, max-age=0, must-revalidate\n'+marker+'\n')))throw Error('Unexpected storefront Link header templates');
      const hints=styles.map(href=>'<'+href+'>; rel=preload; as=style; fetchpriority="high"');
      await writeFile(target,headers.replaceAll(marker,marker+', '+hints.join(', ')));
    }
  }
};
export default defineConfig({integrations:[react(),storefrontPreload],site:'https://moinmuttonmart.in',build:{inlineStylesheets:'never'},
  // The CSP allows pictures from 'self' only, so an SVG must stay a file and never become a data: address.
  vite:{build:{assetsInlineLimit:(file)=>file.endsWith('.svg')?false:undefined}}});
