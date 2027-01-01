/** Phosphor Icons 2.1.1 (MIT, see THIRD_PARTY_NOTICES.md): only the files the shop uses, unedited, in src/assets/icons.
 * The key is the symbol name in the page (#moin-g-<key>); the value is the Phosphor file name. */
export const icons={
  home:'house','home-on':'house-fill',cuts:'squares-four','cuts-on':'squares-four-fill',
  basket:'shopping-bag','basket-on':'shopping-bag-fill',chat:'chat-circle-dots','chat-on':'chat-circle-dots-fill',
  plus:'plus',minus:'minus',chevron:'caret-right',arrow:'arrow-right',close:'x',search:'magnifying-glass',check:'check',
  copy:'copy',trash:'trash',message:'whatsapp-logo',phone:'phone',pin:'map-pin',truck:'moped',scale:'scales',
  store:'storefront',insta:'instagram-logo',farm:'barn',clean:'hand-soap',clock:'clock',cash:'money',star:'star'
} as const;
export type IconName=keyof typeof icons;
const files=import.meta.glob<string>('../assets/icons/*.svg',{query:'?raw',import:'default',eager:true});
export function iconPath(file:string):string{
  const d=files['../assets/icons/'+file+'.svg']?.match(/ d="([^"]+)"/)?.[1];
  if(!d)throw Error('Missing icon '+file);
  return d;
}
