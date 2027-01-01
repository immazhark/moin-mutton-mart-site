import {SHOP_WHATSAPP} from '../lib/order/order';
import {DAYS} from '../lib/shop/hours';
import type {HoursSchedule,HoursWindow} from '../lib/shop/hours';

interface ShopFacts {
  name:string;origin:string;neighbourhood:string;city:string;region:string;country:string;
  phone:string;phoneDisplay:string;secondaryPhone:string;secondaryPhoneDisplay:string;instagram:string;
  streetAddress:string|null;postalCode:string|null;mapPin:string|null;hours:HoursSchedule|null;
}
/** Public-safe facts already supplied in docs/ARCHITECTURE.md.
 * The address and listing URL were supplied by the project owner on 29 November 2026; coordinates remain unverified. Regular hours supplied 1 December 2026; holiday exceptions not supplied. */
export const shop:Readonly<ShopFacts>=Object.freeze({
  name:'Moin Mutton Mart',origin:'https://moinmuttonmart.in',
  neighbourhood:'Mallepally',city:'Hyderabad',region:'Telangana',country:'IN',
  phone:'+'+SHOP_WHATSAPP,phoneDisplay:'+91 81437 30054',
  // Owner-confirmed 9 December 2026 for calls and contact.
  secondaryPhone:'+919347055856',secondaryPhoneDisplay:'+91 93470 55856',
  instagram:'https://www.instagram.com/moin_mutton_mart/',
  streetAddress:'Beside Al Ameen Hotel, Mallepally X Road',postalCode:'500001',mapPin:'https://maps.app.goo.gl/pPSioxT4mY2cRuAN9',hours:{weekly:{mon:[{start:540,end:1260}],tue:[{start:540,end:1260}],wed:[{start:540,end:1260}],thu:[{start:540,end:1260}],fri:[{start:540,end:1260}],sat:[{start:540,end:1260}],sun:[{start:540,end:1260}]},exceptions:{}},
});
export const locality=shop.neighbourhood+', '+shop.city;
export const callUrl='tel:'+shop.phone;
export const whatsappUrl='https://wa.me/'+SHOP_WHATSAPP;
export const localityMapUrl=shop.mapPin??('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(locality+', India'));
// Owner flyer (Nov 2026) and renewed project direction, 30 Nov: public business
// claims, not independently audited certification or sourcing guarantees.
export const homeTitle='Halal Mutton & Chicken in Mallepally | '+shop.name;
export const homeDescription='Fresh halal mutton and chicken in Mallepally, Hyderabad. Fresh cuts, hygienic handling, bulk orders, daily 9 AM–9 PM opening hours and free delivery within approximately 4–5 km. Ask on WhatsApp about farther delivery.';
export const openingHoursNote='Opening hours: 9 AM – 9 PM daily.';
export const deliveryLimit='within approx. 4–5 km.';
export const deliveryFarther='Farther away? Ask about Rapido.';
// Facts confirmed by the owner on 2 January 2027. The exact wording waits for the owner's approval before release.
// The mark is the shop's own. Never describe the shop or its meat as certified.
export const halalLabel='Halal, hand-slaughtered';
export const halalNote='Every animal is slaughtered by hand by Muslims, in front of our owner. Our meat comes directly from the halal slaughter.';
// Same listing as mapPin: the short link and the Maps link carry the same Google customer ID.
export const googleProfileUrl='https://g.page/r/CWqhACwWfIT_ECE';
export const googleReviewUrl=googleProfileUrl+'/review';
export const secondaryCallUrl='tel:'+shop.secondaryPhone;
export const paymentNote='Cash and UPI accepted.';
export const canonicalUrl=(path:'/'|'/privacy/'|'/cuts/')=>shop.origin+path;
export const socialLogo=shop.origin+'/images/logo.png';
type GraphNode=Record<string,unknown>&{address?:Record<string,string>};
/** Deliberately partial LocalBusiness entity, not a claim of rich-result eligibility.
 * No product offers, reviews, coordinates or precise delivery boundaries. Regular hours are owner-supplied.
 * Update visible facts and schema together at the launch gate. */
const longDay={mon:'Monday',tue:'Tuesday',wed:'Wednesday',thu:'Thursday',fri:'Friday',sat:'Saturday',sun:'Sunday'} as const;
const clock=(m:number)=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
/** schema.org spec derived from the schedule so structured data cannot drift from the owner-supplied hours. An exception date with no windows is closed all day (opens=closes=00:00). */
export function hoursSpec(h:HoursSchedule){
  const out:object[]=[];
  const groups=new Map<string,{days:string[];w:HoursWindow}>();
  for(const day of DAYS)for(const w of h.weekly[day]){const k=w.start+'-'+w.end;(groups.get(k)??groups.set(k,{days:[],w}).get(k)!).days.push(longDay[day]);}
  for(const {days,w} of groups.values())out.push({'@type':'OpeningHoursSpecification',dayOfWeek:days,opens:clock(w.start),closes:clock(w.end)});
  for(const [date,ws] of Object.entries(h.exceptions))for(const w of ws.length?ws:[{start:0,end:0}])
    out.push({'@type':'OpeningHoursSpecification',validFrom:date,validThrough:date,opens:clock(w.start),closes:clock(w.end)});
  return out;
}
export function shopGraph():{'@context':string;'@graph':GraphNode[]}{
  const home=canonicalUrl('/');
  const business=home+'#shop',site=home+'#website',page=home+'#webpage';
  return {'@context':'https://schema.org','@graph':[
    {'@type':'Store','@id':business,name:shop.name,url:home,telephone:[shop.phone,shop.secondaryPhone],paymentAccepted:'Cash, UPI',
      description:homeDescription,logo:socialLogo,
      address:{'@type':'PostalAddress',addressLocality:shop.city,addressRegion:shop.region,addressCountry:shop.country,
        ...(shop.streetAddress?{streetAddress:shop.streetAddress}:{}),...(shop.postalCode?{postalCode:shop.postalCode}:{})},
      ...(shop.mapPin?{hasMap:shop.mapPin}:{}),
      ...(shop.hours?{openingHoursSpecification:hoursSpec(shop.hours)}:{}),
      sameAs:[shop.instagram,...(shop.mapPin?[shop.mapPin]:[])]},
    {'@type':'WebSite','@id':site,name:shop.name,url:home,publisher:{'@id':business},inLanguage:'en-IN'},
    {'@type':'WebPage','@id':page,name:homeTitle,url:home,description:homeDescription,isPartOf:{'@id':site},about:{'@id':business},inLanguage:'en-IN'},
  ]};
}
export const questions=[
  {question:'What are Kaleji, Gurda, Bheja, Paya and Boti?',answer:'Kaleji is liver, Gurda is kidney, Bheja is brain and Paya is trotters. You can search by the local or the English name. A Kaleji set is liver, heart, lungs and spleen, sold per set, any weight. A Boti set is stomach and intestines only, sold per set.'},
  {question:'Is the mutton from sheep or goat?',answer:'Our mutton is from sheep, not goat.'},
  {question:'Is the meat halal?',answer:'Yes. Moin Mutton Mart offers halal mutton and chicken, with an emphasis on fresh cuts and hygienic handling.'},
  {question:'Can I request meat for a function?',answer:'Yes. Ask the shop on WhatsApp about bulk mutton or chicken for weddings and other functions. The shop confirms the quantity, rate and timing with you.'},
  {question:'How can I check today’s rate?',answer:'If the shop has published a current rate, it shows next to the cut. If not, ask the shop on WhatsApp or by phone. The shop confirms the final weight and price.'},
  {question:'Can I request a preferred cut?',answer:'Yes. Add the item, open your request and choose “Add cut/preparation note”. The shop confirms whether it can prepare it that way.'},
  {question:'Can I collect my request or ask for delivery?',answer:'Yes. Choose pickup or delivery in your request. Home delivery is free within approx. 4–5 km. For a farther address or a large order, ask the shop: delivery is agreed with you, free or by Rapido, and any charge and timing are confirmed first.'},
  {question:'Is my request confirmed when I open WhatsApp?',answer:'No. WhatsApp opens a draft and you send it. The shop then confirms availability, final weight, price and timing. There is no payment on this website.'},
] as const;
