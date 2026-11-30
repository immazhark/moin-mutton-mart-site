// Diagnostic only: compare a single fetch hint on copies of the same build.
// This never changes the production artifact or release acceptance thresholds.
import {strict as assert} from 'node:assert';
import {cpSync,mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync,openSync,closeSync} from 'node:fs';
import {join,isAbsolute,resolve} from 'node:path';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';

const origin='http://127.0.0.1:4324';
function withoutHint(html){
  const tags=[...html.matchAll(/<script\b[^>]*>/gi)].map(m=>m[0]).filter(tag=>
    /\stype=(?:"module"|'module'|module)(?=\s|>)/i.test(tag)&&
    /\ssrc=(?:"\/_astro\/Counter\.astro_astro_type_script_[A-Za-z0-9_.-]+\.js"|'\/_astro\/Counter\.astro_astro_type_script_[A-Za-z0-9_.-]+\.js'|\/_astro\/Counter\.astro_astro_type_script_[A-Za-z0-9_.-]+\.js)(?=\s|>)/.test(tag));
  assert.equal(tags.length,1,'expected one storefront controller');
  const tag=tags[0];
  const hint=' fetchpriority="low"';
  assert.equal(tag.split(hint).length,2,'expected one low hint');
  assert.equal(html.split(tag).length,2,'expected one exact tag');
  const replacement=tag.replace(hint,'');
  assert.ok(!/\sfetchpriority(?:\s|=|>)/i.test(replacement),'unexpected duplicate priority');
  return html.replace(tag,replacement);
}
const sample='<script type="module" src="/_astro/Counter.astro_astro_type_script_index_0_lang.Abc.js" fetchpriority="low">';
const unrelated='<img fetchpriority="low"><script type="module" src="/_astro/other.js" fetchpriority="low">';
assert.equal(withoutHint(unrelated+sample),unrelated+sample.replace(' fetchpriority="low"',''));
assert.throws(()=>withoutHint(unrelated));
assert.throws(()=>withoutHint(sample+sample));
assert.throws(()=>withoutHint(sample.replace(' fetchpriority="low"','')));
assert.throws(()=>withoutHint(sample.replace(' fetchpriority="low"',' fetchpriority="high" fetchpriority="low"')));
console.log('PAIRED_HINT_SELF_CHECK passed 5 cases');
if(process.argv.includes('--self-test'))process.exit(0);

const {RUNNER_TEMP:temp,MOIN_EVIDENCE_DIR:output,MOIN_EVIDENCE_TOOLS:tools,CHROME_PATH:chrome}=process.env;
assert.ok([temp,output,tools,chrome].every(p=>p&&isAbsolute(p)));
assert.ok(output.startsWith(temp+'/')&&tools.startsWith(temp+'/'));
const work=mkdtempSync(join(temp,'moin-paired-'));
const out=join(output,'paired-controller-priority');
mkdirSync(out,{recursive:true});
const current=join(work,'low');
const control=join(work,'default');
const results=[];
try{
  cpSync(resolve('dist'),current,{recursive:true});
  cpSync(current,control,{recursive:true});
  const html=readFileSync(join(current,'index.html'),'utf8');
  const altered=withoutHint(html);
  assert.equal(Buffer.byteLength(html)-Buffer.byteLength(altered),Buffer.byteLength(' fetchpriority="low"'));
  writeFileSync(join(control,'index.html'),altered);
  // ABBA: two fresh Lighthouse launches per condition, on the same runner,
  // same loopback port, identical build/headers/settings except one hint.
  for(const [i,variant] of ['default','low','low','default'].entries()){
    const label=(i+1)+'-'+variant;
    const log=openSync(join(out,label+'-server.log'),'w');
    const server=spawn('python3',['tests/support/serve-preview.py','4324',variant==='low'?current:control],{stdio:['ignore',log,log]});
    closeSync(log);
    const exited=once(server,'exit');
    try{
      let ready=false;
      for(let tries=0;tries<30;tries++){
        if(server.exitCode!==null)throw Error('preview server exited');
        try{
          const r=await fetch(origin+'/',{redirect:'error',signal:AbortSignal.timeout(1000)});
          if(r.ok){
            assert.equal(await r.text(),variant==='low'?html:altered,'wrong served build');
            ready=true;break;
          }
        }catch(e){if(e?.code==='ERR_ASSERTION')throw e;}
        await delay(250);
      }
      assert.ok(ready,'preview server not ready');
      const reportPath=join(out,label+'.json');
      execFileSync(join(tools,'node_modules','.bin','lighthouse'),[origin+'/','--quiet','--output=json','--output-path='+reportPath,
        '--chrome-flags=--headless=new --no-sandbox --disable-background-networking "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"',
        '--only-categories=performance,accessibility,best-practices,seo'],{stdio:'inherit',timeout:120000,env:{...process.env,CHROME_PATH:chrome}});
      const report=JSON.parse(readFileSync(reportPath,'utf8'));
      assert.ok(!report.runtimeError,'Lighthouse runtime error');
      const obs=report.audits.metrics?.details?.items?.[0]??{};
      const finite=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0?value:null;
      const lcp=finite(report.audits['largest-contentful-paint']?.numericValue);
      assert.notEqual(lcp,null,'missing LCP');
      const row={label,variant,lcpMs:lcp,observedLcpMs:finite(obs.observedLargestContentfulPaint),fcpMs:finite(report.audits['first-contentful-paint']?.numericValue),benchmarkIndex:finite(report.environment?.benchmarkIndex),lighthouseVersion:report.lighthouseVersion,throttlingMethod:report.configSettings?.throttlingMethod,throttling:report.configSettings?.throttling};
      results.push(row);console.log('PAIRED_HINT_SAMPLE '+JSON.stringify(row));
    }finally{
      if(server.exitCode===null)server.kill();
      await exited;
    }
  }
  const summarize=variant=>{
    const sorted=results.filter(r=>r.variant===variant).map(r=>r.lcpMs).sort((a,b)=>a-b);
    assert.equal(sorted.length,2);
    return {samples:sorted,medianMs:(sorted[0]+sorted[1])/2,rangeMs:sorted[1]-sorted[0]};
  };
  const summary={sha:process.env.GITHUB_SHA??null,scope:'same-runner ABBA, two samples per condition; diagnostic, not release or field acceptance',default:summarize('default'),low:summarize('low'),results};
  writeFileSync(join(out,'summary.json'),JSON.stringify(summary,null,2)+'\n');
  console.log('PAIRED_HINT_SUMMARY '+JSON.stringify(summary));
}finally{rmSync(work,{recursive:true,force:true});}
