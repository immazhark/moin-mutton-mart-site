import {describe,it,expect} from 'vitest';
import {products} from '../src/data/products';
import {encodeCampaignRecovery,decodeCampaignRecovery,CAMPAIGN_RECOVERY_KEY} from '../src/lib/catalogue/campaign-recovery';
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
