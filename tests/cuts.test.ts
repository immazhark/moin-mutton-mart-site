import {describe,expect,it} from 'vitest';
import {products,productSearch} from '../src/data/products';
import {cutDishes,cutPhoto,dishCuts,dishes,localName,regions,specialities,viewLabel} from '../src/data/cuts';

const all=[...regions,...specialities];
const ids=products.map(p=>p.id);
describe('cut guide data',()=>{
  it('names ten regions and five speciality cuts once each',()=>{
    expect(regions.map(c=>c.id)).toEqual(['head','neck','shoulder','ribs','loin','leg','breast','flank','shanks','trotters']);
    expect(specialities).toHaveLength(5);
    expect(new Set(all.map(c=>c.id)).size).toBe(15);
  });
  it('links only to existing products and never presents boneless meat or mince as a region',()=>{
    const linked=all.flatMap(c=>c.productId??[]);
    expect(linked.every(id=>ids.includes(id))).toBe(true);
    expect(new Set(linked).size).toBe(linked.length);
    expect(linked).not.toContain('boneless');expect(linked).not.toContain('mince');
    expect(regions.filter(c=>!c.productId).map(c=>c.id)).toEqual(['breast','flank','shanks']);
  });
  it('takes local names from the catalogue',()=>{
    expect(all.map(localName).filter(Boolean)).toEqual(['Siri','Gardan','Dasti','Chanp','Puth','Raan','Kaleji','Gurda','Bheja']);
    expect(viewLabel(regions[5])).toBe('View Raan');
    expect(viewLabel(regions[9])).toBe('View Paya');
  });
  it('keeps dishes and cuts in agreement',()=>{
    for(const dish of dishes){
      for(const id of dish.cuts)expect(cutDishes(regions.find(r=>r.id===id)!)).toContain(dish.name);
      for(const id of dish.counter??[])expect(ids).toContain(id);
    }
    expect(dishCuts(dishes[0])).toBe('Hind leg (Raan), Shoulder (Dasti), Mutton with bone');
  });
  it('makes no price, stock or cooking-time statement and invents no photo',()=>{
    expect(JSON.stringify(all)).not.toMatch(/₹|rupee|\d|in stock|available|minutes|hours|healthy/i);
    expect(['breast','flank','shanks','liver-set','brain','boti-set'].map(id=>cutPhoto(all.find(c=>c.id===id)!))).toEqual(Array(6).fill(undefined));
  });
  it('still finds Mutton neck by the earlier spelling',()=>{
    for(const q of ['gardan','garden'])expect([...productSearch(q)]).toEqual(['neck']);
  });
});
