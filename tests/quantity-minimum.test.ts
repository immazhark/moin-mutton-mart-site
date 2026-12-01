import {describe,expect,it} from 'vitest';
import {products} from '../src/data/products';
import {validateSelection,formatRequest} from '../src/lib/order/order';
import {assessQuantity,parseCatalogue} from '../src/lib/catalogue/contract';
import {decodeDraft} from '../src/lib/order/storage';

const kidney=products.find(p=>p.id==='kidney')!;
const selection=(quantity:number)=>({productId:'kidney',quantity,note:''});
describe('owner-confirmed kidney minimum',()=>{
  it('rejects a single kidney without imposing pair-only increments',()=>{
    expect(()=>validateSelection(products,selection(1))).toThrow('Invalid selection');
    for(const quantity of [2,3,4])expect(validateSelection(products,selection(quantity))).toBe(kidney);
    expect(()=>formatRequest(products,[selection(1)],'discuss','')).toThrow();
    expect(formatRequest(products,[selection(3)],'discuss','')).toContain('Quantity: 3 pieces');
  });
  it('blocks below-minimum requests and respects available stock above the minimum',()=>{
    const catalogue=parseCatalogue({schemaVersion:1,revision:1,updatedAt:100,operationId:'minimum-fixture',acceptingRequests:true,showPrices:false,
      offers:Object.fromEntries(products.map(p=>[p.id,{enabled:true,pricePaise:null,priceVisibility:'ask',availability:'available',stockQuantity:3,priceUpdatedAt:100,availabilityUpdatedAt:100}]))},products);
    expect(assessQuantity(catalogue,kidney,1)).toEqual({kind:'blocked',reason:'invalid_quantity'});
    expect(assessQuantity(catalogue,kidney,2)).toEqual({kind:'requestable',confirmationRequired:false});
    expect(assessQuantity(catalogue,kidney,3)).toEqual({kind:'requestable',confirmationRequired:false});
    expect(assessQuantity(catalogue,kidney,4)).toEqual({kind:'blocked',reason:'insufficient_stock'});
  });
  it('discards incompatible saved quantities without silently increasing them',()=>{
    for(const version of [2,3]){
      const item=(quantity:number)=>({...selection(quantity),note:undefined,...(version===3?{unit:'piece'}:{})});
      const raw=(quantity:number)=>JSON.stringify({version,startedAt:1000,items:[item(quantity)]});
      expect(decodeDraft(raw(1),products,1001)).toBeNull();
      expect(decodeDraft(raw(2),products,1001)?.items).toEqual([selection(2)]);
      expect(decodeDraft(raw(3),products,1001)?.items).toEqual([selection(3)]);
    }
  });
});
