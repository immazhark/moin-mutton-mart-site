import {defineConfig} from 'astro/config';
import react from '@astrojs/react';
import {readFile,writeFile,stat} from 'node:fs/promises';

// Build-time only: use the exact fingerprinted styles already required by
// the static homepage. Never guess hashes, preload deferred dialogs, or
// change the actual stylesheet links or CSP. The storefront module alone
// receives a lower fetch hint; its execution and readiness contract is unchanged.
const storefrontPreload={
  name:'moin-storefront-preload',
  hooks:{
    'astro:build:done':async({dir})=>{
      const html=await readFile(new URL('index.html',dir),'utf8');
      const head=html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1];
      if(!head)throw Error('Missing generated storefront head');
      const styles=[];
      const blockingTags=[];
      const wideTags=[];
      for(const [tag] of head.matchAll(/<link\b[^>]*>/gi)){
        const attr=name=>tag.match(new RegExp('\\s'+name+'=(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))','i'))?.slice(1).find(value=>value!==undefined);
        if(attr('rel')!=='stylesheet')continue;
        const href=attr('href');
        if(!href||!/^\/_astro\/[A-Za-z0-9_.-]+\.css$/.test(href)||href.includes('..')||attr('crossorigin')!==undefined||attr('integrity')!==undefined)throw Error('Unexpected initial storefront stylesheet');
        if(!(await stat(new URL(href.slice(1),dir))).isFile())throw Error('Missing generated storefront stylesheet');
        if(attr('data-storefront-wide')==='true'){
          if(attr('media')!=='(min-width: 640px)'||!href.startsWith('/_astro/storefront-wide.'))throw Error('Unexpected responsive stylesheet');
          wideTags.push(tag);
          continue;
        }
        if(attr('media')!==undefined)throw Error('Unexpected initial stylesheet media');
        if(!styles.includes(href))styles.push(href);
        blockingTags.push(tag);
      }
      if(!styles.length||styles.length>3||wideTags.length!==1)throw Error('Unexpected storefront stylesheet count');
      const target=new URL('_headers',dir);
      const headers=await readFile(target,'utf8');
      const marker='  Link: </art/approved-hero.webp>; rel=preload; as=image; fetchpriority="high"';
      const routes=['/','/index.html'];
      if(headers.split(marker).length!==routes.length+1||routes.some(route=>!headers.includes('\n'+route+'\n  Cache-Control: public, max-age=0, must-revalidate\n'+marker+'\n')))throw Error('Unexpected storefront Link header templates');
      const hints=styles.map(href=>'<'+href+'>; rel=preload; as=style; fetchpriority="high"');
      // The measured homepage trace showed this non-render-blocking module
      // competing at High priority with the hero image. Match only Astro's
      // emitted fingerprinted storefront controller, not an arbitrary script.
      const controllers=[...html.matchAll(/<script\b[^>]*>/gi)].filter(([tag])=>
        /\stype=(?:"module"|'module'|module)(?=\s|>)/i.test(tag)&&
        /\ssrc=(?:"\/_astro\/Counter\.astro_astro_type_script_[A-Za-z0-9_.-]+\.js"|'\/_astro\/Counter\.astro_astro_type_script_[A-Za-z0-9_.-]+\.js'|\/_astro\/Counter\.astro_astro_type_script_[A-Za-z0-9_.-]+\.js)(?=\s|>)/.test(tag));
      if(controllers.length!==1)throw Error('Unexpected emitted storefront controller count');
      const [tag]=controllers[0];
      if(/\sfetchpriority(?:\s|=|>)/i.test(tag)||/\sasync(?:\s|=|>)/i.test(tag))throw Error('Unexpected storefront controller attributes');
      // Astro may append its generated shared link after explicit head links.
      // Put the wide-screen override after every shared stylesheet, and do not
      // advertise it in the unconditional HTTP preload hints.
      const wideTag=wideTags[0];
      const lastBlocking=blockingTags.at(-1);
      if(!lastBlocking||html.split(wideTag).length!==2||html.split(lastBlocking).length!==2)throw Error('Ambiguous stylesheet order');
      const orderedHtml=html.replace(wideTag,'').replace(lastBlocking,lastBlocking+wideTag);
      const nextHtml=orderedHtml.replace(tag,tag.slice(0,-1)+' fetchpriority="low">');
      await writeFile(new URL('index.html',dir),nextHtml);
      await writeFile(target,headers.replaceAll(marker,marker+', '+hints.join(', ')));
    }
  }
};
export default defineConfig({integrations:[react(),storefrontPreload],site:'https://moinmuttonmart.in',build:{inlineStylesheets:'never'}});
