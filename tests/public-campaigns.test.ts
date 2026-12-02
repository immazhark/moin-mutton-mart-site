import {describe,expect,it,vi} from 'vitest';
import {products} from '../src/data/products';
import {decodePublicCampaigns,readPublicCampaigns} from '../src/lib/catalogue/public-read';
const project='demo-moin-security';
const name='projects/'+project+'/databases/(default)/documents/public/campaigns';
const special=(over:Record<string,unknown>={})=>({mapValue:{fields:{
  productId:{stringValue:'mutton-bone'},headline:{stringValue:'Fresh mutton with bone today'},enabled:{booleanValue:true},...over
}}});
const fixture=(specials:unknown[]=[special()])=>({name,fields:{
  schemaVersion:{integerValue:'1'},revision:{integerValue:'3'},updatedAt:{timestampValue:'2026-11-29T06:00:00.5Z'},
  operationId:{stringValue:'op-3'},specials:{arrayValue:specials.length?{values:specials}:{}}
}});
describe('public REST campaigns boundary',()=>{
  it('decodes exact Firestore types, including an empty array',()=>{
    expect(decodePublicCampaigns(fixture(),project,products)).toEqual({revision:3,operationId:'op-3',specials:[{productId:'mutton-bone',headline:'Fresh mutton with bone today',enabled:true}]});
    expect(decodePublicCampaigns(fixture([]),project,products).specials).toEqual([]);
  });
  it.each([
    ['wrong document',{...fixture(),name:name+'/private'}],
    ['other collection',{...fixture(),name:name.replace('campaigns','catalogue')}],
    ['extra field',{...fixture(),fields:{...fixture().fields,private:{stringValue:'x'}}}],
    ['wrong wire type',{...fixture(),fields:{...fixture().fields,revision:{doubleValue:3}}}],
    ['non-array specials',{...fixture(),fields:{...fixture().fields,specials:{stringValue:'x'}}}],
    ['unknown array envelope field',{...fixture(),fields:{...fixture().fields,specials:{arrayValue:{unexpected:true}}}}],
    ['mixed array envelope fields',{...fixture(),fields:{...fixture().fields,specials:{arrayValue:{values:[special()],unexpected:true}}}}],
    ['headline with trailing control',fixture([special({headline:{stringValue:'Fresh today\n'}})])],
    ['unknown product',fixture([special({productId:{stringValue:'wagyu'}})])],
    ['discount claim',fixture([special({headline:{stringValue:'Flat 10% off'}})])],
    ['extra special field',fixture([special({discount:{integerValue:'10'}})])],
    ['too many',fixture([special(),special({productId:{stringValue:'boneless'}}),special({productId:{stringValue:'leg'}}),special({productId:{stringValue:'liver'}})])],
  ])('rejects %s',(_n,value)=>{expect(()=>decodePublicCampaigns(value,project,products)).toThrow();});
  it('reads one no-store unauthenticated GET',async()=>{
    const request=vi.fn(async()=>new Response(JSON.stringify(fixture())));
    expect((await readPublicCampaigns(project,'fixture',products,request)).revision).toBe(3);
    const [url,init]=request.mock.calls[0] as unknown as [URL,RequestInit];
    expect(url.pathname.endsWith('/documents/public/campaigns')).toBe(true);
    expect(init).toMatchObject({method:'GET',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'});
  });
  it('treats a missing document as no campaigns, but any other failure as an error',async()=>{
    expect(await readPublicCampaigns(project,'fixture',products,async()=>new Response('{}',{status:404}))).toEqual({revision:0,operationId:null,specials:[]});
    await expect(readPublicCampaigns(project,'fixture',products,async()=>new Response('{}',{status:500}))).rejects.toThrow();
    await expect(readPublicCampaigns(project,'fixture',products,async()=>new Response('not json'))).rejects.toThrow();
    // A successful HTTP response with JSON null is malformed, not a missing document.
    await expect(readPublicCampaigns(project,'fixture',products,async()=>new Response('null',{status:200}))).rejects.toThrow();
  });
});
