// QA branch only, never merged. Stands in for firebase/app, firebase/auth and firebase/firestore (see astro.config.mjs).
// There is no Firebase SDK, network call, account or credential here: all data is made up and stays in this browser tab.
// shortcut: Firestore Rules are not simulated; the emulator suites on main cover them.
import {products} from '../src/data/products';

const STORE='qa-admin-db',SESSION='qa-admin-signed-in';
// The build also renders this page in Node, where there is no tab.
const inTab=typeof window!=='undefined';
if(inTab&&new URLSearchParams(location.search).has('reset')){sessionStorage.clear();history.replaceState(null,'',location.pathname);}

export class Timestamp{
  constructor(readonly seconds:number,readonly nanoseconds:number){}
  toMillis(){return this.seconds*1000+this.nanoseconds/1e6;}
  isEqual(other:Timestamp){return this.seconds===other.seconds&&this.nanoseconds===other.nanoseconds;}
}
type Data=Record<string,unknown>;
const NOW=Symbol('serverTimestamp');
export const serverTimestamp=()=>NOW;
const stamp=(value:unknown,now:Timestamp):unknown=>value===NOW?now
  :typeof value!=='object'||value===null||value instanceof Timestamp||Array.isArray(value)?value
  :Object.fromEntries(Object.entries(value).map(([k,v])=>[k,stamp(v,now)]));
// Campaign records hold arrays, so the store keeps JSON and only timestamps get a marker.
const write=(docs:Data)=>sessionStorage.setItem(STORE,JSON.stringify(docs,(_k,v)=>v instanceof Timestamp?{$t:[v.seconds,v.nanoseconds]}:v));
const read=():Data=>JSON.parse(sessionStorage.getItem(STORE)??'null',(_k,v)=>v?.$t?new Timestamp(v.$t[0],v.$t[1]):v)??seed();
function seed():Data{
  const t=new Timestamp(1,0);
  const docs={'admins/qa-owner':{active:true},'public/catalogue':{schemaVersion:1,revision:1,operationId:'bootstrap',updatedAt:t,acceptingRequests:false,showPrices:false,
    // 500, 510, 520 ... : plainly made-up rates, a different one in each row.
    offers:Object.fromEntries(products.map((p,i)=>[p.id,{enabled:true,pricePaise:(500+10*i)*100,priceVisibility:'inherit',availability:'available',stockQuantity:null,priceUpdatedAt:t,availabilityUpdatedAt:t}]))}};
  write(docs);return docs;
}
async function server(){
  await new Promise(done=>setTimeout(done,400)); // long enough to see "Saving…"
  if(!navigator.onLine)throw Error('offline');
}
const snapshot=(data:unknown)=>({exists:()=>data!==undefined,data:()=>data,metadata:{fromCache:false,hasPendingWrites:false}});

const app={name:'',options:{} as Data};
export const getApps=()=>[];
export const initializeApp=(options:Data,name:string)=>({...app,options,name});
export const getFirestore=(owner:typeof app)=>({app:owner});
export const disableNetwork=async()=>{},enableNetwork=async()=>{};
export const doc=(_db:unknown,...path:string[])=>path.join('/');
export async function getDocFromServer(ref:string){await server();return snapshot(read()[ref]);}
export async function runTransaction<T>(_db:unknown,run:(t:{get:(ref:string)=>Promise<ReturnType<typeof snapshot>>;set:(ref:string,data:Data)=>void})=>Promise<T>):Promise<T>{
  await server();
  const docs=read(),pending:Data={},ms=Date.now(),now=new Timestamp(Math.floor(ms/1000),ms%1000*1e6);
  const result=await run({get:async ref=>snapshot(docs[ref]),set:(ref,data)=>{pending[ref]=stamp(data,now);}});
  write({...docs,...pending});
  return result;
}

type User={uid:string};
const auth={currentUser:(inTab&&sessionStorage.getItem(SESSION)?{uid:'qa-owner'}:null) as User|null};
let notify:(user:User|null)=>void=()=>{};
const become=(user:User|null)=>{auth.currentUser=user;if(user)sessionStorage.setItem(SESSION,'1');else sessionStorage.removeItem(SESSION);notify(user);};
export const browserSessionPersistence=null,browserPopupRedirectResolver=null;
export const initializeAuth=()=>auth;
export class GoogleAuthProvider{setCustomParameters(){}}
export function onAuthStateChanged(_auth:unknown,next:(user:User|null)=>void){notify=next;queueMicrotask(()=>next(auth.currentUser));return()=>{notify=()=>{};};}
export const signInWithPopup=async()=>become({uid:'qa-owner'});
export const signOut=async()=>become(null);

// The console reads specials with the customer page's REST read. Answer it from this tab's store, in Firestore's wire format.
if(inTab){
  const real=window.fetch.bind(window);
  window.fetch=async(input,init)=>{
    const url=new URL(String(input instanceof Request?input.url:input),location.href);
    if(url.hostname!=='firestore.googleapis.com')return real(input,init);
    await server();
    const saved=read()['public/campaigns'] as {schemaVersion:number;revision:number;operationId:string;updatedAt:Timestamp;specials:{productId:string;headline:string;enabled:boolean}[]}|undefined;
    if(!saved)return new Response('{}',{status:404});
    return Response.json({name:url.pathname.replace('/v1/',''),fields:{schemaVersion:{integerValue:String(saved.schemaVersion)},revision:{integerValue:String(saved.revision)},
      operationId:{stringValue:saved.operationId},updatedAt:{timestampValue:new Date(saved.updatedAt.toMillis()).toISOString()},
      specials:{arrayValue:{values:saved.specials.map(s=>({mapValue:{fields:{productId:{stringValue:s.productId},headline:{stringValue:s.headline},enabled:{booleanValue:s.enabled}}}}))}}}});
  };
}
