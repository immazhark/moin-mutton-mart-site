import {decodeBackup,encodeBackup,stockUnits,assertStockUnits,MAX_BACKUP_BYTES} from './owner-form';
import type {CatalogueDraft,SaveIntent} from './publication';
import type {Product} from '../order/order';

export const RECOVERY_KEY='moin-owner-pending-v1';
export const RECOVERY_TTL_MS=2*60*60*1000;
// Preserve the need for explicit audit review without retaining the discarded payload.
export const AUDIT_REVIEW_MARKER='audit-review-required';
export function markAuditReview(key:string):void{
  try{sessionStorage.setItem(key,AUDIT_REVIEW_MARKER);}catch{/* Best effort; current UI still requires review. */}
}
export type RecoveryScope={projectId:string;uid:string};
export type RecoveryIntent=SaveIntent&{draft:CatalogueDraft};
export type RecoveryRecord={createdAt:number;intent:RecoveryIntent};

function exact(value:unknown,keys:readonly string[]):Record<string,unknown>{
  if(typeof value!=='object'||value===null||Array.isArray(value)||
     ![Object.prototype,null].includes(Object.getPrototypeOf(value))||
     Reflect.ownKeys(value).length!==keys.length||!keys.every(k=>Object.hasOwn(value,k)))throw Error('Invalid recovery record');
  return value as Record<string,unknown>;
}
function validScope(scope:RecoveryScope){
  return /^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(scope.projectId)&&
    typeof scope.uid==='string'&&scope.uid.length>0&&scope.uid.length<=128&&!scope.uid.includes('/');
}
function validatedIntent(value:unknown,products:readonly Product[]):RecoveryIntent{
  const i=exact(value,['expectedRevision','operationId','draft']);
  const revision=i.expectedRevision;
  if(typeof revision!=='number'||!Number.isSafeInteger(revision)||revision<1||revision>=Number.MAX_SAFE_INTEGER||
     typeof i.operationId!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(i.operationId))throw Error('Invalid recovery intent');
  const draft=decodeBackup(encodeBackup(i.draft,products),products);
  return {expectedRevision:revision,operationId:i.operationId,draft};
}
/** Only a validated, explicitly submitted operation. No tokens, email, or ordinary draft.
 * Same-tab sessionStorage is a best-effort recovery aid, not a secure vault or queue. */
export function encodeRecovery(scope:RecoveryScope,intent:SaveIntent,products:readonly Product[],createdAt=Date.now()):string{
  if(!validScope(scope)||!Number.isSafeInteger(createdAt)||createdAt<0)throw Error('Invalid recovery scope or time');
  const raw=JSON.stringify({version:2,units:stockUnits(products),projectId:scope.projectId,uid:scope.uid,createdAt,intent:validatedIntent(intent,products)});
  if(new TextEncoder().encode(raw).length>MAX_BACKUP_BYTES)throw Error('Recovery record too large');
  return raw;
}
export function decodeRecovery(raw:string|null,scope:RecoveryScope,products:readonly Product[],now=Date.now()):RecoveryRecord|null{
  try{
    if(!raw||new TextEncoder().encode(raw).length>MAX_BACKUP_BYTES||!validScope(scope)||!Number.isSafeInteger(now))return null;
    const parsed:unknown=JSON.parse(raw);
    const legacy=typeof parsed==='object'&&parsed!==null&&'version' in parsed&&parsed.version===1;
    const value=exact(parsed,legacy?['version','projectId','uid','createdAt','intent']:['version','units','projectId','uid','createdAt','intent']);
    const createdAt=value.createdAt;
    if(value.version!==(legacy?1:2)||value.projectId!==scope.projectId||value.uid!==scope.uid||
       typeof createdAt!=='number'||!Number.isSafeInteger(createdAt)||createdAt<0||createdAt>now||now-createdAt>RECOVERY_TTL_MS)return null;
    const intent=validatedIntent(value.intent,products);
    assertStockUnits(legacy?null:value.units,intent.draft,products);
    return {createdAt,intent};
  }catch{return null;}
}
export function clearRecovery():void{
  try{sessionStorage.removeItem(RECOVERY_KEY);}catch{/* Storage may be unavailable. */}
}
export function storeRecovery(scope:RecoveryScope,intent:SaveIntent,products:readonly Product[],createdAt:number):boolean{
  try{const now=Date.now();if(createdAt>now||now-createdAt>RECOVERY_TTL_MS){markAuditReview(RECOVERY_KEY);return false;}sessionStorage.setItem(RECOVERY_KEY,encodeRecovery(scope,intent,products,createdAt));return true;}
  catch{return false;}
}
export function readRecovery(scope:RecoveryScope,products:readonly Product[]):{kind:'none'|'invalid'|'unavailable'}|{kind:'pending';record:RecoveryRecord}{
  try{
    const raw=sessionStorage.getItem(RECOVERY_KEY);
    if(raw===null)return {kind:'none'};
    const record=decodeRecovery(raw,scope,products);
    if(record)return {kind:'pending',record};
    if(raw!==AUDIT_REVIEW_MARKER)markAuditReview(RECOVERY_KEY);
    return {kind:'invalid'};
  }catch{return {kind:'unavailable'};}
}
