import {products} from './products';
import {cataloguePhoto,photoPath} from './product-photos';

// Educational cut guide. Sources and open questions: docs/qa/BUTCHERS-ATLAS.md.
// No prices, stock or cooking times. A region without a productId is not a product.
export interface Cut {id:string;name:string;productId?:string;where:string;meat:string;cook:string;local?:string;also?:readonly string[]}

/** In number order on the drawing. */
export const regions:readonly Cut[]=[
  {id:'head',name:'Head',productId:'head',where:'In front of the neck.',meat:'Mostly bone, with small pockets of meat that soften slowly.',cook:'Long, slow simmering.',also:['Siri ka salan'],local:'Siri'},
  {id:'neck',name:'Neck',productId:'neck',where:'Between the head and the shoulder.',meat:'Full of flavour. Its connective tissue softens in slow cooking.',cook:'Slow cooking, braising or stewing.',also:['Shorba']},
  {id:'shoulder',name:'Shoulder',productId:'shoulder',where:'Front quarter, above the foreleg.',meat:'Flavourful meat on the bone. It softens in slow cooking.',cook:'Braising, slow cooking or roasting.'},
  {id:'ribs',name:'Rack and ribs',productId:'chops',where:'Upper back, behind the shoulder.',meat:'Tender rib meat on the bone.',cook:'Grilling, roasting or pan-frying.',also:['Mutton chanp']},
  {id:'loin',name:'Loin',productId:'loin',where:'Lower back, between the ribs and the hip.',meat:'A tender section.',cook:'Grilling or pan-searing.'},
  {id:'leg',name:'Hind leg',productId:'leg',where:'Hindquarter, from the hip to the shank.',meat:'Large, meaty and relatively lean.',cook:'Slow cooking, pressure cooking or roasting.',also:['Raan roast']},
  {id:'breast',name:'Breast',where:'Lower chest, under the shoulder and ribs.',meat:'Thin layers of meat, fat and bone.',cook:'Braising or stewing.',also:['Stew']},
  {id:'flank',name:'Flank',where:'Belly, between the ribs and the hind leg.',meat:'A thin cut. Slow cooking softens it.',cook:'Braising or stewing.',also:['Stew']},
  {id:'shanks',name:'Shanks',where:'Lower legs, above the knee and the hock.',meat:'Hard-working muscle around a marrow bone.',cook:'Slow braising, stewing or pressure cooking.',also:['Shorba']},
  {id:'trotters',name:'Trotters',productId:'paya',where:'The feet, below the knee and the hock.',meat:'Bone, skin and tendon. They give a rich, thick broth.',cook:'Slow simmering or pressure cooking.',also:['Paya shorba']},
];
const inside='Inside the animal, so not on the drawing.';
export const specialities:readonly Cut[]=[
  {id:'liver',name:'Liver',productId:'liver',where:inside,meat:'Soft, smooth and quick to cook.',cook:'Quick pan-frying.',also:['Kaleji fry','Kaleji masala']},
  {id:'liver-set',name:'Liver set',productId:'liver-set',where:inside,meat:'Liver, heart, lungs and spleen, sold together.',cook:'Each part cooks differently. Ask the shop for advice.'},
  {id:'kidney',name:'Kidney',productId:'kidney',where:inside,meat:'Small and firm, with a strong flavour.',cook:'Quick pan-frying.',also:['Gurda fry','Gurda masala'],local:'Gurda'},
  {id:'brain',name:'Brain',productId:'brain',where:inside,meat:'Very soft and delicate.',cook:'Gentle frying.',also:['Bheja fry','Bheja masala'],local:'Bheja'},
  {id:'boti-set',name:'Boti set',productId:'boti',where:inside,meat:'Stomach and intestines only, sold together.',cook:'Long simmering or pressure cooking, then frying.',also:['Boti fry','Boti curry']},
];

/** Suggestions, not required ingredients. `counter` lists products that are not one region. */
export const dishes:readonly {name:string;cuts:readonly string[];counter?:readonly string[]}[]=[
  {name:'Biryani',cuts:['leg','shoulder'],counter:['mutton-bone']},
  {name:'Haleem',cuts:['leg','shoulder'],counter:['boneless']},
  {name:'Nihari',cuts:['shanks','trotters','neck','head']},
  {name:'Paya',cuts:['trotters']},
  {name:'Mutton curry',cuts:['neck','shoulder','leg','breast','flank'],counter:['mutton-bone']},
  {name:'Kebabs',cuts:['loin'],counter:['mince','boneless']},
  {name:'Grilled chops',cuts:['ribs','loin']},
];

const product=(id?:string)=>products.find(p=>p.id===id);
const withLocal=(name:string,local?:string)=>local?name+' ('+local+')':name;
// The second name line of a set is what it holds, not a local name.
const catalogueName=(cut:Cut)=>{const p=product(cut.productId);return p?.unit==='set'?undefined:p?.localName;};
export const localName=(cut:Cut)=>catalogueName(cut)??cut.local;
export const cutDishes=(cut:Cut)=>[...dishes.filter(d=>d.cuts.includes(cut.id)).map(d=>d.name),...(cut.also??[])];
/** A product that is not a region carries its id, so the guide can link to it. */
export const dishCuts=(dish:typeof dishes[number]):{name:string;productId?:string}[]=>[
  ...dish.cuts.map(id=>{const cut=regions.find(r=>r.id===id)!;return {name:withLocal(cut.name,localName(cut))};}),
  ...(dish.counter??[]).map(id=>{const p=product(id)!;return {name:withLocal(p.name,p.localName),productId:id};}),
];
export const cutPhoto=(cut:Cut)=>{
  const photo=cut.productId?cataloguePhoto(cut.productId):undefined;
  return photo&&{src:photoPath(photo,320),alt:photo.alt??photo.name+', product photo'};
};
export const viewLabel=(cut:Cut)=>'View '+(catalogueName(cut)??product(cut.productId)!.name);
