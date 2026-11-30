import {describe,it,expect,vi} from 'vitest';
import {products} from '../src/data/products';
import {encodeCampaignRecovery,decodeCampaignRecovery,CAMPAIGN_RECOVERY_KEY,readCampaignRecovery,storeCampaignRecovery,clearCampaignRecovery} from '../src/lib/catalogue/campaign-recovery';
import {RECOVERY_KEY,RECOVERY_TTL_MS} from '../src/lib/catalogue/owner-recovery';

const scope={projectId:'demo-moin-security',uid:'fixture-owner'};
const now=1000000;
const intent=()=>({expectedRevision:0,operationId:'first-special',specials:[{productId:'mutton-bone',headline:'Counter selection',enabled:true}]});
describe('campaign interrupted-save recovery',()=>{
  it('retains the exact submitted intent, including first revision, separately from inventory recovery',()=>{
    const data=intent(),raw=encodeCampaignRecovery(scope,data,products,now);
    expect(CAMPAIGN_RECOVERY_KEY).not.toBe(RECOVERY_KEY);
    expect(raw).not.toMatch(/email|password|accessToken|refreshToken/);
    expect(decodeCampaignRecovery(raw,scope,products,now+1000)).toEqual({createdAt:now,intent:data});
    expect(decodeCampaignRecovery(raw,scope,products,now+RECOVERY_TTL_MS)).not.toBeNull();
  });
  it('rejects the wrong account, project, future time and expired records',()=>{
    const raw=encodeCampaignRecovery(scope,intent(),products,now);
    for(const other of [{...scope,uid:'different'},{...scope,projectId:'other-project'}])expect(decodeCampaignRecovery(raw,other,products,now)).toBeNull();
    expect(decodeCampaignRecovery(raw,scope,products,now-1)).toBeNull();
    expect(decodeCampaignRecovery(raw,scope,products,now+RECOVERY_TTL_MS+1)).toBeNull();
  });
  it('rejects injected fields, invalid IDs and unsupported campaigns',()=>{
    const raw=JSON.parse(encodeCampaignRecovery(scope,intent(),products,now));
    for(const value of [{...raw,token:'fake'},{...raw,version:2},{...raw,intent:{...raw.intent,expectedRevision:-1}},{...raw,intent:{...raw.intent,expectedRevision:Number.MAX_SAFE_INTEGER}},{...raw,intent:{...raw.intent,operationId:'a/b'}},{...raw,intent:{...raw.intent,specials:[{productId:'mutton-bone',headline:'10% off',enabled:true}]}},{...raw,intent:{...raw.intent,specials:[...raw.intent.specials,...raw.intent.specials]}}]){
      expect(decodeCampaignRecovery(JSON.stringify(value),scope,products,now)).toBeNull();
    }
    expect(decodeCampaignRecovery('x'.repeat(4097),scope,products,now)).toBeNull();
    expect(()=>encodeCampaignRecovery(scope,{...intent(),operationId:'bad/id'},products,now)).toThrow();
  });
});

it('retains only an audit-review marker after invalid or expired recovery, including reload',()=>{
  const values=new Map<string,string>();
  vi.stubGlobal('sessionStorage',{getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>values.set(key,value),removeItem:(key:string)=>values.delete(key)});
  vi.spyOn(Date,'now').mockReturnValue(now+RECOVERY_TTL_MS+1);
  try{
    for(const raw of [encodeCampaignRecovery(scope,intent(),products,now),'malformed-private-payload']){
      values.set(CAMPAIGN_RECOVERY_KEY,raw);
      expect(readCampaignRecovery(scope,products)).toEqual({kind:'invalid'});
      expect(values.get(CAMPAIGN_RECOVERY_KEY)).toBe('audit-review-required');
      expect(readCampaignRecovery(scope,products)).toEqual({kind:'invalid'});
    }
    expect(storeCampaignRecovery(scope,intent(),products,now)).toBe(false);
    expect(values.get(CAMPAIGN_RECOVERY_KEY)).toBe('audit-review-required');
    clearCampaignRecovery();
    expect(readCampaignRecovery(scope,products)).toEqual({kind:'none'});
    expect(storeCampaignRecovery(scope,intent(),products,Date.now())).toBe(true);
    expect(readCampaignRecovery(scope,products)).toMatchObject({kind:'pending'});
  }finally{vi.restoreAllMocks();vi.unstubAllGlobals();}
});
