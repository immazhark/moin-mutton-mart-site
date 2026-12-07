import type {APIRoute} from 'astro';
import {getImage} from 'astro:assets';
import logo from '../assets/logo.png';
import {shop} from '../data/shop';
// Install-to-home-screen identity only: no service worker, no offline cache, so prices and availability are never served stale.
const square=(size:number)=>getImage({src:logo,width:size,height:size,fit:'contain',background:'#591721',format:'png'});
export const GET:APIRoute=async()=>{
  const [small,large]=await Promise.all([square(192),square(512)]);
  return new Response(JSON.stringify({
    id:'/',name:shop.name,short_name:'Moin Mutton',start_url:'/',scope:'/',display:'standalone',
    orientation:'portrait',background_color:'#591721',theme_color:'#591721',
    icons:[{src:small.src,sizes:'192x192',type:'image/png'},{src:large.src,sizes:'512x512',type:'image/png'},
    // Logo scaled so its corners sit inside the 80% maskable safe circle (half-diagonal 0.384 of the side).
    {src:'/images/icon-maskable-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'}],
  }),{headers:{'Content-Type':'application/manifest+json; charset=utf-8'}});
};
