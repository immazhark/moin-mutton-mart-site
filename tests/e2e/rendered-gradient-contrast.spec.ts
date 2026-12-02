import {test,expect,type Locator,type Page} from '@playwright/test';

// Axe cannot resolve the painted gradient background in these specific states.
// Hide only the target glyphs without changing layout, then sample every
// backdrop pixel inside their rendered text bounds. This is a conservative
// contrast check, not a substitute for assistive technology or full WCAG review.
async function measureBackdrop(page:Page,target:Locator){
  await expect(target).toBeVisible();
  const info=await target.evaluate(el=>{
    const style=getComputedStyle(el);
    const svg=el instanceof SVGTextElement;
    const color=svg?style.fill:style.color;
    const match=color.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/);
    if(!match)throw Error('Non-opaque foreground requires separate review: '+color);
    for(let node:Element|null=el;node;node=node.parentElement){
      const css=getComputedStyle(node);
      if(css.opacity!=='1'||css.mixBlendMode!=='normal'||css.filter!=='none')throw Error('Composited foreground requires separate review');
    }
    const rects:{left:number;top:number;right:number;bottom:number}[]=[];
    if(svg){
      // Individual SVG character boxes exclude empty space between glyphs.
      const matrix=el.getScreenCTM();
      if(!matrix)throw Error('Missing SVG transform');
      for(let i=0;i<el.getNumberOfChars();i++){
        const box=el.getExtentOfChar(i);
        const points=[new DOMPoint(box.x,box.y),new DOMPoint(box.x+box.width,box.y),new DOMPoint(box.x,box.y+box.height),new DOMPoint(box.x+box.width,box.y+box.height)].map(p=>p.matrixTransform(matrix));
        rects.push({left:Math.min(...points.map(p=>p.x)),right:Math.max(...points.map(p=>p.x)),top:Math.min(...points.map(p=>p.y)),bottom:Math.max(...points.map(p=>p.y))});
      }
    }else{
      const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
      for(let node=walker.nextNode();node;node=walker.nextNode()){
        if(!node.textContent?.trim())continue;
        const range=document.createRange();range.selectNodeContents(node);
        for(const box of Array.from(range.getClientRects()))rects.push({left:box.left,top:box.top,right:box.right,bottom:box.bottom});
      }
    }
    return {rects:rects.filter(r=>r.right>r.left&&r.bottom>r.top),color:match.slice(1).map(Number),text:el.textContent?.trim(),svg,original:el.getAttribute('style')};
  });
  expect(info.rects.length).toBeGreaterThan(0);
  await target.evaluate((el,svg)=>{
    const styled=el as HTMLElement|SVGElement;
    styled.style.setProperty(svg?'fill':'color','transparent','important');
    styled.style.setProperty('text-shadow','none','important');
  },info.svg);
  try{
    const image=await page.screenshot({animations:'disabled',scale:'css'});
    const ratio=await page.evaluate(async({png,rects,color})=>{
      const bytes=Uint8Array.from(atob(png),c=>c.charCodeAt(0));
      const bitmap=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
      const canvas=document.createElement('canvas');
      canvas.width=bitmap.width;canvas.height=bitmap.height;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      if(!ctx)throw Error('Missing canvas context');
      ctx.drawImage(bitmap,0,0);bitmap.close();
      const luminance=(c:number[])=>c.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
      const fg=luminance(color);
      let worst=21,samples=0;
      for(const rect of rects){
        const x=Math.ceil(rect.left),y=Math.ceil(rect.top),right=Math.floor(rect.right),bottom=Math.floor(rect.bottom);
        if(x<0||y<0||right>canvas.width||bottom>canvas.height)throw Error('Text bounds outside captured viewport');
        if(right<=x||bottom<=y)continue;
        const data=ctx.getImageData(x,y,right-x,bottom-y).data;
        for(let i=0;i<data.length;i+=4){
          const bg=luminance([data[i],data[i+1],data[i+2]]);
          worst=Math.min(worst,(Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05));samples++;
        }
      }
      if(!samples)throw Error('No backdrop pixels sampled');
      return {worst,samples};
    },{png:image.toString('base64'),rects:info.rects,color:info.color});
    console.log('RENDERED_BACKDROP_CONTRAST',JSON.stringify({text:info.text,...ratio}));
    expect(ratio.worst,info.text).toBeGreaterThanOrEqual(4.5);
  }finally{
    await target.evaluate((el,original)=>{if(original===null)el.removeAttribute('style');else el.setAttribute('style',original);},info.original);
  }
}

test('hero and disconnected owner gradient text remain readable on actual rendered backgrounds',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  for(const width of [320,390,1280]){
    await page.setViewportSize({width,height:844});
    await page.goto('/');
    await page.locator('.market-hero-photo img').evaluate((img:HTMLImageElement)=>img.decode());
    await page.evaluate(()=>document.fonts.ready);
    await expect(page.getByRole('button',{name:'Add Mutton with bone',exact:true})).toBeEnabled();
    for(const selector of ['.market-hero-copy > .market-kicker','.market-headline em','.market-intro','.market-cta','.market-hero-photo figcaption']){
      await measureBackdrop(page,page.locator(selector));
    }
    // Seal is decorative (aria-hidden); the text still deserves visual review.
    // Its ornamental ring/lines are outside the text-only gradient check.
    await page.goto('/admin/');
    await expect(page.getByRole('heading',{name:'Owner access is not connected'})).toBeVisible();
    await page.evaluate(()=>document.fonts.ready);
    for(const selector of ['.owner-kicker','.owner-welcome h1','.owner-intro'])await measureBackdrop(page,page.locator(selector));
  }
});
