import {normalizeSpecials} from './campaigns';
import type {CampaignIntent} from './campaigns-firestore';
import {RECOVERY_TTL_MS,AUDIT_REVIEW_MARKER,markAuditReview,type RecoveryScope} from './owner-recovery';
import type {Product} from '../order/order';

const storageName='moin-campaign-pending-v1';
export const CAMPAIGN_RECOVERY_KEY=storageName;
const MAX_BYTES=4096;
type CampaignRecovery={createdAt:number;intent:CampaignIntent};
function exact(value:unknown,keys:readonly string[]):Record<string,unknown>{
  if(typeof value!=='object'||value===null||Array.isArray(value)||
     ![Object.prototype,null].includes(Object.getPrototypeOf(value))||
     Reflect.ownKeys(value).length!==keys.length||!keys.every(k=>Object.hasOwn(value,k)))throw Error('Invalid campaign recovery record');
  return value as Record<string,unknown>;
}
function validScope(scope:RecoveryScope){
  return /^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(scope.projectId)&&
    typeof scope.uid==='string'&&scope.uid.length>0&&scope.uid.length<=128&&!scope.uid.includes('/');
}
function validateIntent(value:unknown,products:readonly Product[]):CampaignIntent{
  const raw=exact(value,['expectedRevision','operationId','specials']);
  const revision=raw.expectedRevision;
  if(typeof revision!=='number'||!Number.isSafeInteger(revision)||revision<0||revision>=Number.MAX_SAFE_INTEGER||
     typeof raw.operationId!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(raw.operationId))throw Error('Invalid campaign recovery intent');
  return {expectedRevision:revision,operationId:raw.operationId,specials:normalizeSpecials(raw.specials,products)};
}
export function encodeCampaignRecovery(scope:RecoveryScope,intent:CampaignIntent,products:readonly Product[],createdAt=Date.now()):string{
  if(!validScope(scope)||!Number.isSafeInteger(createdAt)||createdAt<0)throw Error('Invalid campaign recovery scope or time');
  const raw=JSON.stringify({version:1,projectId:scope.projectId,uid:scope.uid,createdAt,intent:validateIntent(intent,products)});
  if(new TextEncoder().encode(raw).length>MAX_BYTES)throw Error('Campaign recovery record too large');
  return raw;
}
export function decodeCampaignRecovery(raw:string|null,scope:RecoveryScope,products:readonly Product[],now=Date.now()):CampaignRecovery|null{
  try{
    if(!raw||new TextEncoder().encode(raw).length>MAX_BYTES||!validScope(scope)||!Number.isSafeInteger(now))return null;
    const value=exact(JSON.parse(raw),['version','projectId','uid','createdAt','intent']);
    const createdAt=value.createdAt;
    if(value.version!==1||value.projectId!==scope.projectId||value.uid!==scope.uid||
       typeof createdAt!=='number'||!Number.isSafeInteger(createdAt)||createdAt<0||createdAt>now||now-createdAt>RECOVERY_TTL_MS)return null;
    return {createdAt,intent:validateIntent(value.intent,products)};
  }catch{return null;}
}
export function hasCampaignRecovery():boolean{
  try{return sessionStorage.getItem(CAMPAIGN_RECOVERY_KEY)!==null;}catch{return false;}
}
export function clearCampaignRecovery():void{
  try{sessionStorage.removeItem(CAMPAIGN_RECOVERY_KEY);}catch{/* Storage unavailable. */}
}
export function storeCampaignRecovery(scope:RecoveryScope,intent:CampaignIntent,products:readonly Product[],createdAt:number):boolean{
  try{
    const now=Date.now();
    if(createdAt>now||now-createdAt>RECOVERY_TTL_MS){markAuditReview(CAMPAIGN_RECOVERY_KEY);return false;}
    sessionStorage.setItem(CAMPAIGN_RECOVERY_KEY,encodeCampaignRecovery(scope,intent,products,createdAt));return true;
  }catch{return false;}
}
export function readCampaignRecovery(scope:RecoveryScope,products:readonly Product[]):{kind:'none'|'invalid'|'unavailable'}|{kind:'pending';record:CampaignRecovery}{
  try{
    const raw=sessionStorage.getItem(CAMPAIGN_RECOVERY_KEY);
    if(raw===null)return {kind:'none'};
    const record=decodeCampaignRecovery(raw,scope,products);
    if(record)return {kind:'pending',record};
    // Keep only the warning, not an expired or untrusted payload.
    if(raw!==AUDIT_REVIEW_MARKER)markAuditReview(CAMPAIGN_RECOVERY_KEY);
    return {kind:'invalid'};
  }catch{return {kind:'unavailable'};}
}
