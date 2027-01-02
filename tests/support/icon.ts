import type {Locator} from '@playwright/test';

/** The icon has a size, and the file that it shows loads from this site. */
export const iconShown=(icon:Locator)=>icon.evaluate(async el=>{
  const file=[...getComputedStyle(el).backgroundImage.matchAll(/url\("([^"]+)"\)/g)].at(-1)?.[1],box=el.getBoundingClientRect();
  if(!file||new URL(file).origin!==location.origin||!box.width||!box.height)return false;
  const image=new Image();image.src=file;
  return image.decode().then(()=>image.naturalWidth>0,()=>false);
});
