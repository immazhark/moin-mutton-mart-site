import {displayedRate,type Catalogue} from './contract';
import {parsePrice,availabilityOptions,visibilityOptions,type OwnerForm} from './owner-form';
import type {CatalogueDraft} from './publication';
import type {Product} from '../order/order';

const currency=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2,trailingZeroDisplay:'stripIfInteger'});
export const rupees=(paise:number|null):string=>paise===null?'No rate':currency.format(paise/100);
export const stockUnit=(product:Product):string=>product.unit==='g'?'grams':product.unit==='piece'?'pieces':'sets';
export const rateUnit=(product:Product):string=>'₹'+(product.pricingBasis?' per '+product.pricingBasis:'');

/** The words on the customer's card. Same condition as the storefront controller: a confirmed unit, then displayedRate. */
export function customersSee(catalogue:Parameters<typeof displayedRate>[0],product:Product):string{
  const rate=product.pricingBasis?displayedRate(catalogue,product.id):null;
  return rate?.kind==='visible'?rupees(rate.pricePaise)+' / '+product.pricingBasis:'ask for rate';
}
/** The same for a typed rate. Null means that the typed text is not a valid rate. */
export function typedCustomersSee(form:OwnerForm,product:Product):string|null{
  const {price,priceVisibility}=form.offers[product.id];
  try{return customersSee({showPrices:form.showPrices,offers:{[product.id]:{priceVisibility,pricePaise:parsePrice(price)}}},product);}
  catch{return null;}
}

// A lost or added digit changes a rate about ten times. Normal meat prices do not halve or double between two saves.
// So only a new rate under half or over double the old one is marked. A first rate has no old rate, so it is always marked.
function rateMark(from:number|null,to:number|null):string{
  if(to===null)return '';
  if(from===null)return 'First rate for this product. There is no old rate to compare.';
  return to*2<from?'Less than half of the old rate.':to>from*2?'More than double the old rate.':'';
}
function rateSize(from:number|null,to:number|null):string{
  if(from===null||to===null)return '';
  const percent=Math.floor(Math.abs(to-from)*100/from);
  return (percent<1?'less than 1':percent)+'% '+(to<from?'lower':'higher');
}
interface ReviewChange {label:string;from:string;to:string}
export interface ReviewItem {product:Product;rate:{from:number|null;to:number|null;size:string}|null;mark:string;sees:string;changes:ReviewChange[]}
export type Acknowledgement='requests'|'prices'|'rates';
export interface DraftReview {
  /** The new value, or null when the save does not change it. */
  acceptingRequests:boolean|null;showPrices:boolean|null;
  visibleRates:number;items:ReviewItem[];acknowledge:Acknowledgement[];
}
/** Every difference between the saved catalogue and a validated draft, with what the owner must confirm. Never changes a value. */
export function reviewDraft(base:Catalogue,draft:CatalogueDraft,products:readonly Product[]):DraftReview{
  const items:ReviewItem[]=[];
  const label=<T extends string>(options:readonly (readonly [T,string])[],value:T)=>options.find(([key])=>key===value)?.[1]??value;
  for(const product of products){
    const a=base.offers[product.id],b=draft.offers[product.id];
    const stock=(quantity:number|null)=>quantity===null?'unknown':quantity+' '+stockUnit(product);
    const changes:ReviewChange[]=[];
    if(a.priceVisibility!==b.priceVisibility)changes.push({label:'Rate display',from:label(visibilityOptions,a.priceVisibility),to:label(visibilityOptions,b.priceVisibility)});
    if(a.enabled!==b.enabled)changes.push({label:'Listed in shop',from:a.enabled?'yes':'no',to:b.enabled?'yes':'no'});
    if(a.availability!==b.availability)changes.push({label:'Availability',from:label(availabilityOptions,a.availability),to:label(availabilityOptions,b.availability)});
    if(a.stockQuantity!==b.stockQuantity)changes.push({label:'Stock',from:stock(a.stockQuantity),to:stock(b.stockQuantity)});
    const rate=a.pricePaise===b.pricePaise?null:{from:a.pricePaise,to:b.pricePaise,size:rateSize(a.pricePaise,b.pricePaise)};
    if(!rate&&!changes.length)continue;
    const sees=customersSee(draft,product);
    // The shop-wide switch has its own confirmation. This one is a rate that the product's own setting makes public.
    const shown=a.priceVisibility!==b.priceVisibility&&customersSee(base,product)==='ask for rate'&&sees!=='ask for rate';
    items.push({product,rate,changes,sees,mark:(rate&&rateMark(rate.from,rate.to))||(shown?'Customers can see this rate after the save.':'')});
  }
  const acceptingRequests=base.acceptingRequests===draft.acceptingRequests?null:draft.acceptingRequests;
  const showPrices=base.showPrices===draft.showPrices?null:draft.showPrices;
  const acknowledge:Acknowledgement[]=[];
  if(acceptingRequests)acknowledge.push('requests');
  if(showPrices)acknowledge.push('prices');
  if(items.some(item=>item.mark))acknowledge.push('rates');
  return {acceptingRequests,showPrices,visibleRates:products.filter(p=>customersSee(draft,p)!=='ask for rate').length,items,acknowledge};
}
