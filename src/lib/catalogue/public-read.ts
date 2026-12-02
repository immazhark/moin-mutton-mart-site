import {parseCatalogue,type Catalogue} from './contract';
import type {Product} from '../order/order';
import {getPublicConfig} from './public-config';
import {NO_CAMPAIGNS,parseCampaigns,type Campaigns} from './campaigns';

const MAX_DOCUMENT_BYTES=65536;
const TIMEOUT_MS=8000;
const fail=():never=>{throw Error('Invalid public catalogue document');};
type Fields=Record<string,unknown>;
type Stamp={seconds:number;nanos:number};
function record(value:unknown):Fields{
  if(typeof value!=='object'||value===null||Array.isArray(value)||![Object.prototype,null].includes(Object.getPrototypeOf(value)))return fail();
  return value as Fields;
}
function wire(value:unknown):[string,unknown]{
  const fields=record(value);
  const keys=Object.keys(fields);
  if(keys.length!==1)return fail();
  return [keys[0],fields[keys[0]]];
}
function stamp(value:unknown):Stamp{
  const [type,raw]=wire(value);
  if(type!=='timestampValue'||typeof raw!=='string')return fail();
  const match=/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,9}))?Z$/.exec(raw);
  if(!match)return fail();
  const ms=Date.parse(match[1]+'Z');
  if(!Number.isFinite(ms)||ms<0||new Date(ms).toISOString().slice(0,19)!==match[1])return fail();
  return {seconds:ms/1000,nanos:Number((match[2]??'').padEnd(9,'0'))};
}
function millis(t:Stamp){return t.seconds*1000+Math.floor(t.nanos/1000000);}
function noLater(t:Stamp,limit:Stamp):number{
  if(t.seconds>limit.seconds||(t.seconds===limit.seconds&&t.nanos>limit.nanos))return fail();
  return millis(t);
}
function scalar(value:unknown):unknown{
  const [kind,data]=wire(value);
  if(kind==='nullValue'&&data===null)return null;
  if(kind==='booleanValue'&&typeof data==='boolean')return data;
  if(kind==='stringValue'&&typeof data==='string')return data;
  if(kind==='integerValue'&&typeof data==='string'&&/^-?(?:0|[1-9]\d*)$/.test(data)){
    const n=Number(data);
    if(Number.isSafeInteger(n))return n;
  }
  return fail();
}
function map(value:unknown):Fields{
  const [kind,data]=wire(value);
  if(kind!=='mapValue')return fail();
  const m=record(data);
  if(Object.keys(m).length!==1||!Object.hasOwn(m,'fields'))return fail();
  return record(m.fields);
}
function documentName(projectId:string,id:'catalogue'|'campaigns'='catalogue'):string{
  if(!/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(projectId))return fail();
  return 'projects/'+projectId+'/databases/(default)/documents/public/'+id;
}
/** The wire decoder must agree with the authenticated SDK's normalized contract.
 * It accepts no arbitrary field types, paths, maps, or future offer timestamps. */
export function decodePublicDocument(value:unknown,projectId:string,products:readonly Product[]):Catalogue{
  const doc=record(value);
  if(doc.name!==documentName(projectId))return fail();
  const fields=record(doc.fields);
  const updatedAt=stamp(fields.updatedAt);
  const normalized=Object.fromEntries(Object.entries(fields).map(([key,field])=>{
    if(key==='updatedAt')return [key,millis(updatedAt)];
    if(key==='offers'){
      const offers=Object.fromEntries(Object.entries(map(field)).map(([id,offer])=>[id,
        Object.fromEntries(Object.entries(map(offer)).map(([k,v])=>[k,k==='priceUpdatedAt'||k==='availabilityUpdatedAt'?noLater(stamp(v),updatedAt):scalar(v)]))
      ]));
      return [key,offers];
    }
    return [key,scalar(field)];
  }));
  return parseCatalogue(normalized,products);
}
/** One anonymous fixed-document GET. No SDK, token, list, polling or persistent cache.
 * A Firebase web API key is a public project identifier, not authorization.
 * Returns null only for a 404 when the document is allowed to be absent. */
async function getPublicJson(projectId:string,apiKey:string,id:'catalogue'|'campaigns',request:typeof fetch,allowMissing:boolean):Promise<unknown|null>{
  if(!apiKey||!/^[^\s]+$/.test(apiKey))return fail();
  const url=new URL('https://firestore.googleapis.com/v1/'+documentName(projectId,id));
  url.searchParams.set('key',apiKey);
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),TIMEOUT_MS);
  let stream:ReadableStream<Uint8Array>|null=null;
  let reader:ReadableStreamDefaultReader<Uint8Array>|undefined;
  let complete=false;
  try{
    const response=await request(url,{method:'GET',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:controller.signal});
    stream=response.body;
    if(response.redirected)throw Error('Fresh catalogue unavailable');
    if(allowMissing&&response.status===404)return null;
    if(!response.ok)throw Error('Fresh catalogue unavailable');
    const declared=response.headers.get('content-length');
    if(declared!==null&&Number(declared)>MAX_DOCUMENT_BYTES)return fail();
    // Bound decompressed bytes as well as the advertised response length.
    if(!stream)return fail();
    reader=stream.getReader();
    const decoder=new TextDecoder('utf-8',{fatal:true});
    let size=0,body='';
    for(;;){
      const {value,done}=await reader.read();
      if(done){complete=true;break;}
      size+=value.byteLength;
      if(size>MAX_DOCUMENT_BYTES)return fail();
      body+=decoder.decode(value,{stream:true});
    }
    body+=decoder.decode();
    const json:unknown=JSON.parse(body);
    // Null is reserved for an explicitly allowed HTTP 404, never a 2xx body.
    return json===null?fail():json;
  }finally{
    // Do not leave an unread response running after a status, size or decoder
    // rejection. Cancellation is best-effort; never await a stalled transport.
    if(!complete){
      controller.abort();
      void (reader?reader.cancel():stream?.cancel())?.catch(()=>{});
    }
    reader?.releaseLock();
    clearTimeout(timeout);
  }
}
export async function readPublicDocument(projectId:string,apiKey:string,products:readonly Product[],request:typeof fetch=fetch):Promise<Catalogue>{
  return decodePublicDocument(await getPublicJson(projectId,apiKey,'catalogue',request,false),projectId,products);
}
/** Owner daily specials. A missing document simply means no campaigns. */
export function decodePublicCampaigns(value:unknown,projectId:string,products:readonly Product[]):Campaigns{
  const doc=record(value);
  if(doc.name!==documentName(projectId,'campaigns'))return fail();
  const fields=record(doc.fields);
  const normalized=Object.fromEntries(Object.entries(fields).map(([key,field])=>{
    if(key==='updatedAt'){stamp(field);return [key,undefined];}
    if(key==='specials'){
      const [kind,data]=wire(field);
      if(kind!=='arrayValue')return fail();
      const envelope=record(data);
      const keys=Object.keys(envelope);
      // Firestore encodes an empty array as {} or {values:[]}; no other
      // envelope fields or non-array values are part of the wire contract.
      if(keys.length===0)return [key,[]];
      if(keys.length!==1||!Object.hasOwn(envelope,'values'))return fail();
      const values=envelope.values;
      if(!Array.isArray(values)||values.length>3)return fail();
      return [key,values.map(item=>Object.fromEntries(Object.entries(map(item)).map(([k,v])=>[k,scalar(v)])))];
    }
    return [key,scalar(field)];
  }));
  if(!Object.hasOwn(fields,'updatedAt'))return fail();
  delete normalized.updatedAt;
  return parseCampaigns(normalized,products);
}
export async function readPublicCampaigns(projectId:string,apiKey:string,products:readonly Product[],request:typeof fetch=fetch):Promise<Campaigns>{
  const json=await getPublicJson(projectId,apiKey,'campaigns',request,true);
  return json===null?NO_CAMPAIGNS:decodePublicCampaigns(json,projectId,products);
}
export function loadPublicCatalogue(products:readonly Product[]):Promise<Catalogue>{
  const config=getPublicConfig();
  if(!config)return Promise.reject(Error('Live catalogue is not configured'));
  return readPublicDocument(config.projectId,config.apiKey,products);
}
export function loadPublicCampaigns(products:readonly Product[]):Promise<Campaigns>{
  const config=getPublicConfig();
  if(!config)return Promise.reject(Error('Live catalogue is not configured'));
  return readPublicCampaigns(config.projectId,config.apiKey,products);
}
