import {describe,expect,it,vi} from 'vitest';
import {recordOnce} from './support/lighthouse-recording.mjs';

const failing=(times:number)=>{let n=0;return vi.fn(()=>{if(n++<times)throw Error('exit 1');return 'report';});};

describe('Lighthouse recording',()=>{
  it('does not repeat a completed measurement',()=>{
    const run=failing(0),onRetry=vi.fn();
    expect(recordOnce({run,errorCode:()=>null,onRetry})).toBe('report');
    expect(run).toHaveBeenCalledTimes(1);
    expect(onRetry).not.toHaveBeenCalled();
  });
  it('records again, and logs it, when the trace has no start mark',()=>{
    const run=failing(2),onRetry=vi.fn();
    expect(recordOnce({run,errorCode:()=>'NO_NAVSTART',onRetry})).toBe('report');
    expect(onRetry.mock.calls.map(([retry])=>retry.attempt)).toEqual([1,2]);
  });
  it('fails after three attempts',()=>{
    const run=failing(9);
    expect(()=>recordOnce({run,errorCode:()=>'NO_NAVSTART',onRetry:()=>{}})).toThrow('exit 1');
    expect(run).toHaveBeenCalledTimes(3);
  });
  it.each(['NO_FCP','PAGE_HUNG',null])('fails at once for any other error: %s',code=>{
    const run=failing(9);
    expect(()=>recordOnce({run,errorCode:()=>code,onRetry:()=>{}})).toThrow('exit 1');
    expect(run).toHaveBeenCalledTimes(1);
  });
});
