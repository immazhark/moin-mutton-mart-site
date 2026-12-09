import {describe,it,expect} from 'vitest';
import {products} from '../src/data/products';
import {estimateOrder,validateSelection} from '../src/lib/order/order';
// E03/B4 regression vectors: integer grams and paise, no inferred or partial totals.
const sel=(productId:string,quantity:number)=>({productId,quantity,note:''});
const total=(s:ReturnType<typeof sel>[],rates:Record<string,number|null>)=>estimateOrder(products,s,rates);
describe('pricing vectors',()=>{
  it('prices leg per kilogram in 500 g steps and rejects 750 g',()=>{
    expect(total([sel('leg',1500)],{leg:110000})).toEqual({kind:'complete',totalPaise:165000});
    expect(()=>validateSelection(products,sel('leg',750))).toThrow();
  });
  it('accepts kidney from two pieces and rejects one, fractional, negative and NaN counts',()=>{
    for(const q of [2,3,5])expect(validateSelection(products,sel('kidney',q)).id).toBe('kidney');
    for(const q of [0,1,2.5,-2,NaN,Infinity])expect(()=>validateSelection(products,sel('kidney',q))).toThrow();
  });
  it('rejects unsafe integer quantities',()=>{
    expect(()=>validateSelection(products,sel('brain',Number.MAX_SAFE_INTEGER+1))).toThrow();
  });
  it('prices kidney per piece, and never turns an unknown rate into a partial or zero total',()=>{
    expect(total([sel('brain',2),sel('kidney',2)],{brain:13000,kidney:3500})).toEqual({kind:'complete',totalPaise:33000});
    expect(total([sel('brain',2),sel('kidney',2)],{brain:13000})).toEqual({kind:'confirmation_required'});
    expect(total([sel('brain',2)],{})).toEqual({kind:'confirmation_required'});
    expect(total([sel('brain',2)],{brain:null})).toEqual({kind:'confirmation_required'});
  });
  it('prices chicken per kg: half a kilo is half the rate, a bird count needs the shop to confirm the weight',()=>{
    expect(total([sel('skinless',500)],{skinless:30000})).toEqual({kind:'complete',totalPaise:15000});
    expect(total([sel('live-chicken',1)],{'live-chicken':30000})).toEqual({kind:'confirmation_required'});
  });
  it('rejects invalid rates and duplicate lines',()=>{
    for(const rate of [NaN,-1,0,1.5,Infinity,10_000_001])expect(()=>total([sel('brain',2)],{brain:rate})).toThrow();
    expect(()=>total([sel('brain',2),sel('brain',2)],{brain:13000})).toThrow();
  });
  it('sums mixed weight and piece lines and rounds once per weight line',()=>{
    expect(total([sel('leg',500),sel('brain',2),sel('head',1)],{leg:110000,brain:13000,head:22000})).toEqual({kind:'complete',totalPaise:55000+26000+22000});
    expect(total([sel('liver',250)],{liver:62003})).toEqual({kind:'complete',totalPaise:15501});
    expect(total([sel('liver',250)],{liver:62001})).toEqual({kind:'complete',totalPaise:15500});
  });
});
