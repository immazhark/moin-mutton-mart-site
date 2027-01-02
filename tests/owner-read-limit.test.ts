import {afterEach,beforeEach,expect,it,vi} from 'vitest';
const sdk=vi.hoisted(()=>({getDocFromServer:vi.fn(),disableNetwork:vi.fn(async()=>{}),enableNetwork:vi.fn(async()=>{})}));
vi.mock('firebase/firestore',async original=>({...await original<typeof import('firebase/firestore')>(),doc:(_db:unknown,...path:string[])=>path.join('/'),...sdk}));
import {getActiveMembership} from '../src/lib/catalogue/firestore';

const db={} as never;
const member={exists:()=>true,data:()=>({active:true}),metadata:{fromCache:false,hasPendingWrites:false}};
beforeEach(()=>{vi.useFakeTimers();});
afterEach(()=>{vi.useRealTimers();vi.clearAllMocks();});

it('a stuck connection ends at eight seconds, grants nothing, and reconnects for the retry',async()=>{
  sdk.getDocFromServer.mockReturnValueOnce(new Promise(()=>{})).mockResolvedValueOnce(member);
  let outcome='waiting';
  const stuck=getActiveMembership(db,'owner').then(()=>{outcome='granted';},()=>{outcome='failed';});
  await vi.advanceTimersByTimeAsync(7999);
  expect(outcome).toBe('waiting');
  await vi.advanceTimersByTimeAsync(1);
  await stuck;
  expect(outcome).toBe('failed');
  expect([sdk.disableNetwork.mock.calls.length,sdk.enableNetwork.mock.calls.length]).toEqual([1,1]);
  await expect(getActiveMembership(db,'owner')).resolves.toBe(true);
  expect(vi.getTimerCount()).toBe(0);
});
it('a normal answer leaves the connection alone',async()=>{
  sdk.getDocFromServer.mockResolvedValueOnce(member);
  await expect(getActiveMembership(db,'owner')).resolves.toBe(true);
  await vi.advanceTimersByTimeAsync(9000);
  expect(sdk.disableNetwork).not.toHaveBeenCalled();
});
