import {describe,expect,it} from 'vitest';
import {products} from '../src/data/products';
import {parseCatalogue} from '../src/lib/catalogue/contract';
import {editableDraft} from '../src/lib/catalogue/publication';
import {formFromCatalogue} from '../src/lib/catalogue/owner-form';
import {customersSee,reviewDraft,typedCustomersSee} from '../src/lib/catalogue/owner-review';

// Made-up rates. Shop closed and rates hidden, as before an opening.
const current=(change={})=>parseCatalogue({schemaVersion:1,revision:1,updatedAt:100,operationId:'bootstrap',acceptingRequests:false,showPrices:false,...change,
  offers:Object.fromEntries(products.map(p=>[p.id,{enabled:true,pricePaise:p.id==='brain'?null:80000,priceVisibility:p.id==='brain'?'ask':'inherit',availability:'available',stockQuantity:null,priceUpdatedAt:100,availabilityUpdatedAt:100}]))},products);
const product=(id:string)=>products.find(p=>p.id===id)!;
function review(edit:(draft:ReturnType<typeof editableDraft>)=>void,base=current()){
  const draft=editableDraft(base);edit(draft);return reviewDraft(base,draft,products);
}
const rateOf=(from:number,to:number)=>{
  const base=current();base.offers.leg.pricePaise=from;
  return review(draft=>{draft.offers.leg.pricePaise=to;},base).items[0];
};

describe('owner review before a save',()=>{
  it('marks a lost or added digit, and names product, old rate, new rate and size',()=>{
    expect(rateOf(80000,8000)).toMatchObject({product:{id:'leg',pricingBasis:'kg'},rate:{from:80000,to:8000,size:'90% lower'},mark:'Less than half of the old rate.'});
    expect(rateOf(8000,80000)).toMatchObject({rate:{size:'900% higher'},mark:'More than double the old rate.'});
  });
  it('lists normal price moves without a mark, up to exactly half and exactly double',()=>{
    for(const [to,size] of [[84000,'5% higher'],[76000,'5% lower'],[40000,'50% lower'],[160000,'100% higher'],[80001,'less than 1% higher']] as const)
      expect(rateOf(80000,to)).toMatchObject({rate:{to,size},mark:''});
    expect(rateOf(80000,39999).mark).not.toBe('');
    expect(rateOf(80000,160001).mark).not.toBe('');
  });
  it('marks a first rate, and does not mark a removed rate',()=>{
    const result=review(draft=>{draft.offers.brain.pricePaise=3000;draft.offers.leg.pricePaise=null;draft.offers.leg.priceVisibility='ask';});
    expect(result.items.map(i=>[i.product.id,i.rate?.from,i.rate?.to,i.mark!==''])).toEqual([['leg',80000,null,false],['brain',null,3000,true]]);
    expect(result.acknowledge).toEqual(['rates']);
  });
  it('lists the other changes of several products and asks no confirmation for them',()=>{
    const result=review(draft=>{Object.assign(draft.offers.leg,{enabled:false,availability:'sold_out',stockQuantity:500});draft.offers.paya.stockQuantity=0;});
    expect(result.items.map(i=>i.changes)).toEqual([
      [{label:'Listed in shop',from:'yes',to:'no'},{label:'Availability',from:'Available',to:'Sold out'},{label:'Stock',from:'unknown',to:'500 grams'}],
      [{label:'Stock',from:'unknown',to:'0 sets'}]]);
    expect(result.acknowledge).toEqual([]);
  });
  it('needs one confirmation for each switch that opens the shop, and none to close it',()=>{
    expect(review(draft=>{draft.acceptingRequests=true;})).toMatchObject({acceptingRequests:true,showPrices:null,items:[],acknowledge:['requests']});
    expect(review(draft=>{draft.showPrices=true;})).toMatchObject({showPrices:true,visibleRates:products.length-1,acknowledge:['prices']});
    const open=current({acceptingRequests:true,showPrices:true});
    expect(review(draft=>{draft.acceptingRequests=false;draft.showPrices=false;},open)).toMatchObject({acceptingRequests:false,showPrices:false,visibleRates:0,acknowledge:[]});
  });
  it('marks a hidden rate that the product setting makes public',()=>{
    const result=review(draft=>{draft.offers.leg.priceVisibility='show';});
    expect(result.items[0]).toMatchObject({rate:null,sees:'₹800 / kg',mark:'Customers can see this rate after the save.'});
    expect(result.acknowledge).toEqual(['rates']);
  });
});

it('says what customers see with the storefront rule, for saved and typed rates',()=>{
  const form=formFromCatalogue(current());
  expect(customersSee(current(),product('leg'))).toBe('ask for rate');
  expect(typedCustomersSee(form,product('leg'))).toBe('ask for rate');
  form.showPrices=true;form.offers.leg.price='850.5';
  expect(typedCustomersSee(form,product('leg'))).toBe('₹850.50 / kg');
  expect(typedCustomersSee(form,product('live-chicken'))).toBe('₹800 / kg');
  expect(typedCustomersSee(form,{...product('leg'),pricingBasis:null})).toBe('ask for rate');
  form.offers.leg.priceVisibility='ask';
  expect(typedCustomersSee(form,product('leg'))).toBe('ask for rate');
  form.offers.leg.price='85O';
  expect(typedCustomersSee(form,product('leg'))).toBeNull();
});
