// Batch 02 (owner-approved 8 December 2026: head, paya, kidney, skinless chicken, live chicken) shares this folder.
// Mutton with bone and liver set: owner-confirmed 29 December 2026. Record: docs/design/IMAGE-PROVENANCE.md.
// `representative`: AI-generated image approved for temporary use, 30 December 2026. Replace it with an authentic photograph.
// Batch 01: exact English and Roman Hindi/Urdu names supplied by the project owner.
// Enhanced product photography, not evidence of current stock or a particular order.
export interface ProductPhoto {slug:string;name:string;localName:string;category:string;productId:string|null;alt?:string;representative?:true}
export const productPhotos:readonly ProductPhoto[]=[
  {
    "slug": "mutton-with-bone",
    "name": "Mutton with bone",
    "localName": "",
    "category": "Mutton",
    "productId": "mutton-bone"
  },
  {
    "slug": "chicken-gizzards",
    "name": "Chicken Gizzards",
    "localName": "Sangdane",
    "category": "Chicken",
    "productId": null
  },
  {
    "slug": "mutton-loin",
    "name": "Mutton Loin",
    "localName": "Puth",
    "category": "Mutton",
    "productId": "loin"
  },
  {
    "slug": "chicken-leg-pieces",
    "name": "Chicken Leg Pieces",
    "localName": "Chicken Raan",
    "category": "Chicken",
    "productId": null
  },
  {
    "slug": "mutton-liver",
    "name": "Liver",
    "localName": "Kaleji",
    "category": "Speciality cuts",
    "productId": "liver"
  },
  {
    "slug": "mutton-neck",
    "name": "Mutton Neck",
    "localName": "Gardan",
    "category": "Mutton",
    "productId": "neck"
  },
  {
    "slug": "mutton-mince",
    "name": "Mutton Mince",
    "localName": "Keema",
    "category": "Mutton",
    "productId": "mince"
  },
  {
    "slug": "mutton-chops",
    "name": "Mutton Chops",
    "localName": "Chanp",
    "category": "Mutton",
    "productId": "chops"
  },
  {
    "slug": "mutton-leg",
    "name": "Mutton Leg",
    "localName": "Raan",
    "category": "Mutton",
    "productId": "leg"
  },
  {
    "slug": "boneless-mutton",
    "name": "Boneless Mutton",
    "localName": "Baghair Haddi",
    "category": "Mutton",
    "productId": "boneless"
  },
  {
    "slug": "mutton-shoulder",
    "name": "Mutton Shoulder",
    "localName": "Dasti",
    "category": "Mutton",
    "productId": "shoulder"
  },
  {
    "slug": "mutton-head",
    "name": "Head",
    "localName": "",
    "category": "Speciality cuts",
    "productId": "head"
  },
  {
    "slug": "mutton-paya",
    "name": "Paya",
    "localName": "",
    "category": "Speciality cuts",
    "productId": "paya"
  },
  {
    "slug": "mutton-liver-set",
    "name": "Liver set",
    "localName": "",
    "category": "Speciality cuts",
    "productId": "liver-set",
    "alt": "Raw mutton liver set with liver and lungs"
  },
  {
    "slug": "mutton-boti-set-representative",
    "name": "Boti set",
    "localName": "",
    "category": "Speciality cuts",
    "productId": "boti",
    "alt": "Raw mutton boti set with tripe and intestines, representative image",
    "representative": true
  },
  {
    "slug": "mutton-brain-representative",
    "name": "Brain",
    "localName": "",
    "category": "Speciality cuts",
    "productId": "brain",
    "alt": "Raw mutton brain, representative image",
    "representative": true
  },
  {
    "slug": "mutton-kidney",
    "name": "Kidney",
    "localName": "",
    "category": "Speciality cuts",
    "productId": "kidney"
  },
  {
    "slug": "skinless-chicken",
    "name": "Skinless chicken",
    "localName": "",
    "category": "Chicken",
    "productId": "skinless"
  },
  {
    "slug": "boneless-chicken-representative",
    "name": "Boneless chicken",
    "localName": "",
    "category": "Chicken",
    "productId": "boneless-chicken",
    "alt": "Raw boneless chicken pieces, representative image",
    "representative": true
  },
  {
    "slug": "live-chicken",
    "name": "Live chicken",
    "localName": "",
    "category": "Chicken",
    "productId": "live-chicken"
  }
];
export const cataloguePhoto=(id:string)=>productPhotos.find(photo=>photo.productId===id);
export const enquiryPhotos=productPhotos.filter(photo=>photo.productId===null);
export const photoPath=(photo:ProductPhoto,size:320|800)=>'/art/products/batch-01/'+photo.slug+'-'+size+'.webp';
