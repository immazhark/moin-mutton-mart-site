import {describe,it,expect} from 'vitest';
import {productSearch} from '../src/data/products';
// Approved local names reach the right product; search never adds products.
describe('local-name search',()=>{
  it('finds brain by Bheja and Maghaz',()=>{
    for(const q of ['bheja','Maghaz','  MAGHAZ  '])expect([...productSearch(q)]).toEqual(['brain']);
  });
  it('finds head by Siri and the liver set by its owner-named parts',()=>{
    expect([...productSearch('siri')]).toEqual(['head']);
    for(const q of ['kaleji set','dil','phephda','phepse','tilli'])expect([...productSearch(q)]).toEqual(['liver-set']);
  });
  it('returns nothing for an unrelated or punctuation-only query',()=>{
    for(const q of ['fish','???'])expect(productSearch(q).size).toBe(0);
  });
});
