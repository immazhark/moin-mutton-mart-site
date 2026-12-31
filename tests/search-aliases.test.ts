import {describe,it,expect} from 'vitest';
import {products,productSearch} from '../src/data/products';
// Approved local names reach the right product; search never adds products.
describe('local-name search',()=>{
  it('finds brain by Bheja and Maghaz',()=>{
    for(const q of ['bheja','Maghaz','  MAGHAZ  '])expect([...productSearch(q)]).toEqual(['brain']);
  });
  it('finds head by Siri and the liver set by its owner-named parts',()=>{
    expect([...productSearch('siri')]).toEqual(['head']);
    for(const q of ['kaleji set','dil','phephda','phepse','tilli','heart','lungs','spleen'])expect([...productSearch(q)]).toEqual(['liver-set']);
  });
  it('finds the boti set by what it holds and every mutton cut by its species',()=>{
    for(const q of ['boti','tripe','stomach','intestine','sheep tripe'])expect([...productSearch(q)]).toEqual(['boti']);
    expect([...productSearch('sheep')]).toEqual(products.filter(p=>p.category!=='Chicken').map(p=>p.id));
    // Letters on the way to another word do not match the species.
    expect([...productSearch('sho')]).toEqual(['shoulder']);expect(productSearch('sheep chicken').size).toBe(0);
  });
  it('returns nothing for an unrelated or punctuation-only query',()=>{
    for(const q of ['fish','goat','lung boti','???'])expect(productSearch(q).size).toBe(0);
  });
});
