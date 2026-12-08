import {describe,it,expect} from 'vitest';
import {productSearch} from '../src/data/products';
// Approved local names reach the right product; search never adds products.
describe('local-name search',()=>{
  it('finds brain by Bheja and Maghaz',()=>{
    for(const q of ['bheja','Maghaz','  MAGHAZ  '])expect([...productSearch(q)]).toEqual(['brain']);
  });
  it('returns nothing for an unrelated or punctuation-only query',()=>{
    for(const q of ['fish','???'])expect(productSearch(q).size).toBe(0);
  });
});
