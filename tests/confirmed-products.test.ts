import {describe,it,expect} from 'vitest';
import {products} from '../src/data/products';
import {estimateOrder,validateSelection} from '../src/lib/order/order';
import {decodeDraft} from '../src/lib/order/storage';
const selection=(productId:string,quantity:number)=>({productId,quantity,note:''});
describe('confirmed selling units',()=>{
  it('requests leg in 500 g steps and estimates per kilogram',()=>{
    const leg=products.find(p=>p.id==='leg')!;
    expect(leg.unit).toBe('g');
    expect(leg.step).toBe(500);
    expect(()=>validateSelection(products,selection('leg',1))).toThrow();
    expect(()=>validateSelection(products,selection('leg',501))).toThrow();
    expect(estimateOrder(products,[selection('leg',500)],{leg:110000})).toEqual({kind:'complete',totalPaise:55000});
    expect(estimateOrder(products,[selection('leg',1000)],{leg:110000})).toEqual({kind:'complete',totalPaise:110000});
  });
  it('prices confirmed whole heads, brains and boti sets in their stated units',()=>{
    for(const [id,quantity,rate,total] of [['head',2,22000,44000],['brain',2,13000,26000],['boti',2,22000,44000]] as const){
      expect(estimateOrder(products,[selection(id,quantity)],{[id]:rate})).toEqual({kind:'complete',totalPaise:total});
    }
  });
  it('prices kidney per piece at the owner rate with no invented twenty-piece commercial maximum',()=>{
    for(const quantity of [2,3,21,100])expect(validateSelection(products,selection('kidney',quantity)).id).toBe('kidney');
    expect(estimateOrder(products,[selection('kidney',3)],{kidney:3500})).toEqual({kind:'complete',totalPaise:10500});
    expect(estimateOrder(products,[selection('kidney',2)],{kidney:3500})).toEqual({kind:'complete',totalPaise:7000});
    expect(estimateOrder(products,[selection('kidney',3)],{})).toEqual({kind:'confirmation_required'});
  });
  it('discards old piece-based leg drafts without interpreting pieces as grams',()=>{
    for(const version of [2,3]){
      const raw=JSON.stringify({version,startedAt:1000,items:[{productId:'leg',quantity:1,...(version===3?{unit:'piece'}:{})}]});
      expect(decodeDraft(raw,products,1001)).toBeNull();
    }
    const raw=JSON.stringify({version:3,startedAt:1000,items:[{productId:'leg',quantity:500,unit:'g'}]});
    expect(decodeDraft(raw,products,1001)?.items).toEqual([selection('leg',500)]);
  });
});
