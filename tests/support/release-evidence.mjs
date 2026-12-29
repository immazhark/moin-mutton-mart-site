import {chromium} from '@playwright/test';
import {createRequire} from 'node:module';
import {existsSync,mkdirSync,writeFileSync,readFileSync,readdirSync,lstatSync,renameSync,rmSync} from 'node:fs';
import {join,relative,isAbsolute} from 'node:path';
import {execFileSync} from 'node:child_process';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {recordOnce} from './lighthouse-recording.mjs';

const origin='http://127.0.0.1:4324';
const mode=process.env.MODE;
const tools=process.env.MOIN_EVIDENCE_TOOLS;
const output=process.env.MOIN_EVIDENCE_DIR;
const chrome=process.env.CHROME_PATH;
if(!['mobile','desktop','accessibility'].includes(mode)||!tools||!output||!chrome||
   ![tools,output,chrome].every(isAbsolute)||!process.env.RUNNER_TEMP||
   !tools.startsWith(process.env.RUNNER_TEMP+'/')||!output.startsWith(process.env.RUNNER_TEMP+'/')){
  throw Error('Run only in an isolated evidence runner with explicit absolute paths');
}
mkdirSync(output,{recursive:true});
const requireTool=createRequire(join(tools,'package.json'));
const routes=[['home','/'],['cuts','/cuts/'],['privacy','/privacy/'],['admin-unconfigured','/admin/'],['not-found-template','/404.html']];
const flags=['--no-sandbox','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'];
const write=(name,value)=>writeFileSync(join(output,name),JSON.stringify(value,null,2)+'\n');
const print=(name,value)=>console.log(name+' '+JSON.stringify(value));
const problems=[];
const acceptanceFailures=[];
function rejectAcceptance(label,details){
  const failure={label,details};acceptanceFailures.push(failure);print('RELEASE_ACCEPTANCE_FAILURE',failure);
}
function issue(label,error){
  const message=error instanceof Error?error.message:String(error);
  problems.push({label,message});print('EVIDENCE_RUNNER_ERROR',{label,message});
}
function inventory(){
  const walk=dir=>readdirSync(dir).flatMap(name=>{const path=join(dir,name),entry=lstatSync(path);if(entry.isSymbolicLink())throw Error('Unexpected build symlink');return entry.isDirectory()?walk(path):[path];});
  const files=walk('dist').map(path=>{const data=readFileSync(path);return {path:relative('dist',path),bytes:data.length,gzipBytes:gzipSync(data,{level:9}).length};}).sort((a,b)=>b.bytes-a.bytes);
  write('bundle-inventory.json',files);
}
async function laboratory(){
  for(const [name,path] of routes){
    try{
      const destination=join(output,name+'.json');
      const args=[origin+path,'--quiet','--output=json','--output-path='+destination,
        '--chrome-flags='+['--headless=new',...flags].map(flag=>flag.includes(' ')?'"'+flag+'"':flag).join(' '),
        '--only-categories=performance,accessibility,best-practices,seo'];
      if(mode==='desktop')args.push('--preset=desktop');
      // Preserve the actual homepage trace and DevTools log with the existing
      // isolated artifact. This does not alter the Lighthouse settings or gate.
      if(name==='home')args.push('--save-assets');
      recordOnce({
        run:()=>{
          rmSync(destination,{force:true});
          execFileSync(join(tools,'node_modules','.bin','lighthouse'),args,{stdio:'inherit',timeout:120000,env:{...process.env,CHROME_PATH:chrome}});
        },
        // Lighthouse writes the report before it exits with an error.
        errorCode:()=>existsSync(destination)?JSON.parse(readFileSync(destination,'utf8')).runtimeError?.code??null:null,
        onRetry:({attempt,code})=>{
          renameSync(destination,join(output,name+'-unrecorded-'+attempt+'.json'));
          print('LIGHTHOUSE_RECORDING_RETRY',{route:name,mode,attempt,code});
        }
      });
      const report=JSON.parse(readFileSync(destination,'utf8'));
      if(report.runtimeError)throw Error(report.runtimeError.message||'Lighthouse runtime error');
      const metric=id=>report.audits[id]?.numericValue??null;
      const summary={route:name,mode,version:report.lighthouseVersion,scores:Object.fromEntries(Object.entries(report.categories).map(([key,value])=>[key,value.score===null?null:Math.round(value.score*100)])),metrics:{lcpMs:metric('largest-contentful-paint'),cls:metric('cumulative-layout-shift'),tbtMs:metric('total-blocking-time'),fcpMs:metric('first-contentful-paint'),serverResponseMs:metric('server-response-time'),inpMs:null},failedAudits:Object.values(report.audits).filter(x=>x.score!==null&&x.score<1&&x.scoreDisplayMode!=='informative').map(x=>({id:x.id,score:x.score}))};
      print('LIGHTHOUSE_RESULT',summary);
      if(name==='home'){
        // Distinguish measured trace timings from the scored Lighthouse values.
        // Never substitute either diagnostic values or missing values for a gate.
        const observed=report.audits.metrics?.details?.items?.[0]??{};
        const finite=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0?value:null;
        const settings=report.configSettings??{};
        const timing={
          mode,throttlingMethod:settings.throttlingMethod??null,
          benchmarkIndex:finite(report.environment?.benchmarkIndex),
          throttling:Object.fromEntries(['rttMs','throughputKbps','cpuSlowdownMultiplier','requestLatencyMs','downloadThroughputKbps','uploadThroughputKbps'].map(key=>[key,finite(settings.throttling?.[key])])),
          scored:{lcpMs:summary.metrics.lcpMs,fcpMs:summary.metrics.fcpMs,tbtMs:summary.metrics.tbtMs},
          observed:{lcpMs:finite(observed.observedLargestContentfulPaint),fcpMs:finite(observed.observedFirstContentfulPaint),loadMs:finite(observed.observedLoad),domContentLoadedMs:finite(observed.observedDomContentLoaded)},
          scope:'isolated Lighthouse run; observed and scored timings are not interchangeable or field data'
        };
        print('HOME_LIGHTHOUSE_TIMING_CONTEXT',timing);
        write('home-timing-context.json',timing);
        // Report bounded actual Lighthouse insight payloads; retain full JSON and trace in artifacts.
        for(const id of ['lcp-breakdown-insight','lcp-discovery-insight','render-blocking-insight','image-delivery-insight','network-dependency-tree-insight']){
          const audit=report.audits[id];
          if(audit)print('HOME_PERFORMANCE_INSIGHT',{id,score:audit.score,displayValue:audit.displayValue??null,details:JSON.stringify(audit.details??null).slice(0,6000)});
        }
        for(const [metric,limit] of Object.entries({lcpMs:1800,cls:0.02,tbtMs:150})){
          const value=summary.metrics[metric];
          if(!Number.isFinite(value)||value<0||value>limit)rejectAcceptance(`${mode}:${name}:${metric}`,{value,limit});
        }
      }
      // Preserve the audit's actual diagnostic text; do not hide report-only CSP or other console findings.
      const diagnostics=Object.fromEntries(['errors-in-console','inspector-issues'].map(id=>[id,(report.audits[id]?.details?.items??[]).slice(0,12)]));
      print('LIGHTHOUSE_DIAGNOSTICS',{route:name,mode,diagnostics});
    }catch(error){issue(name,error);}
  }
}
// Diagnostic only: coverage is rule matching across the initial document, not
// a safe-to-delete list or an above-the-fold critical CSS extractor. Keep it
// separate from the Lighthouse gate and never interact with the live backend.
async function initialCssCoverage(browser){
  const context=await browser.newContext({viewport:{width:390,height:844}});
  try{
    await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    const page=await context.newPage();
    const cdp=await context.newCDPSession(page);
    const headers=new Map();
    cdp.on('CSS.styleSheetAdded',({header})=>headers.set(header.styleSheetId,header));
    await cdp.send('DOM.enable');
    await cdp.send('CSS.enable');
    await cdp.send('CSS.startRuleUsageTracking');
    await page.goto(origin+'/',{waitUntil:'networkidle'});
    const {ruleUsage}=await cdp.send('CSS.stopRuleUsageTracking');
    const sheets=[];
    for(const [id,header] of headers){
      if(header.isInline||!header.sourceURL||!header.sourceURL.startsWith(origin+'/_astro/'))continue;
      const {text}=await cdp.send('CSS.getStyleSheetText',{styleSheetId:id});
      const rules=ruleUsage.filter(r=>r.styleSheetId===id&&r.used);
      const ranges=rules.map(r=>[Math.max(0,r.startOffset),Math.min(text.length,r.endOffset)]).filter(([a,b])=>b>a).sort((a,b)=>a[0]-b[0]);
      let end=0,matched=0;
      for(const [a,b] of ranges){matched+=Math.max(0,b-Math.max(a,end));end=Math.max(end,b);}
      sheets.push({path:new URL(header.sourceURL).pathname,sourceCodeUnits:text.length,matchedRuleCodeUnits:matched,matchedRules:rules.length});
    }
    if(!sheets.length)throw Error('No emitted storefront stylesheets observed');
    const resources=await page.evaluate(()=>performance.getEntriesByType('resource').filter(r=>r.name.endsWith('.css')||r.name.endsWith('/art/approved-hero.webp')).map(r=>({path:new URL(r.name).pathname,startMs:r.startTime,endMs:r.responseEnd,transferBytes:r.transferSize,decodedBytes:r.decodedBodySize,renderBlockingStatus:r.renderBlockingStatus??null})));
    const result={viewport:{width:390,height:844},scope:'initial unconfigured document, no interaction, rule matches not critical CSS',sheets,resources};
    write('initial-css-coverage.json',result);print('INITIAL_CSS_COVERAGE',result);
  }finally{await context.close();}
}
// Separate diagnostic; these measurements never substitute for the unchanged
// Lighthouse gate. Fresh contexts and a fixed observation window avoid warm
// cache and interaction effects. No external requests or live catalogue.
async function controlledMobileTiming(browser){
  const samples=[];
  const profiles=[
    {name:'unthrottled',cpu:1,latency:0,download:-1,upload:-1},
    {name:'throttled',cpu:4,latency:150,download:200000,upload:93750}
  ];
  for(let trial=1;trial<=3;trial++){
    for(const profile of profiles){
      const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
      try{
        await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
        const page=await context.newPage();
        await page.addInitScript(()=>{
          const entries=[];
          window.__moinTimingEntries=entries;
          for(const type of ['largest-contentful-paint','paint','longtask']){
            if(!PerformanceObserver.supportedEntryTypes.includes(type))continue;
            new PerformanceObserver(list=>{
              for(const entry of list.getEntries()){
                entries.push({type:entry.entryType,name:entry.name,startMs:entry.startTime,durationMs:entry.duration,element:entry.element?.tagName??null,elementClass:entry.element?.getAttribute('class')??null,url:entry.url?new URL(entry.url,location.href).pathname:null,size:entry.size??null});
              }
            }).observe({type,buffered:true});
          }
        });
        const cdp=await context.newCDPSession(page);
        await cdp.send('Network.enable');
        await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
        await cdp.send('Network.emulateNetworkConditionsByRule',{offline:false,matchedNetworkConditions:[{urlPattern:'',latency:profile.latency,downloadThroughput:profile.download,uploadThroughput:profile.upload}]});
        await cdp.send('Emulation.setCPUThrottlingRate',{rate:profile.cpu});
        await page.goto(origin+'/',{waitUntil:'load',timeout:30000});
        await page.waitForFunction(()=>performance.now()>=6000&&window.__moinTimingEntries.some(e=>e.type==='largest-contentful-paint'),{},{timeout:15000});
        const data=await page.evaluate(()=>{
          const nav=performance.getEntriesByType('navigation')[0];
          return {observedMs:performance.now(),entries:window.__moinTimingEntries,document:{responseStart:nav.responseStart,responseEnd:nav.responseEnd,domContentLoaded:nav.domContentLoadedEventEnd,loadEnd:nav.loadEventEnd},resources:performance.getEntriesByType('resource').filter(r=>new URL(r.name).origin===location.origin).map(r=>({path:new URL(r.name).pathname,startMs:r.startTime,endMs:r.responseEnd,transferBytes:r.transferSize,decodedBytes:r.decodedBodySize,renderBlockingStatus:r.renderBlockingStatus??null}))};
        });
        const lcp=data.entries.filter(e=>e.type==='largest-contentful-paint').at(-1);
        const sample={profile:profile.name,trial,lcpMs:lcp.startMs,lcpElement:lcp.element,lcpClass:lcp.elementClass,...data};
        samples.push(sample);
        print('CONTROLLED_MOBILE_SAMPLE',{profile:profile.name,trial,lcpMs:lcp.startMs,lcpElement:lcp.element,lcpClass:lcp.elementClass,document:data.document});
        if(trial===1)await page.screenshot({path:join(output,'controlled-'+profile.name+'-390.png')});
      }finally{await context.close();}
    }
  }
  const summary=profiles.map(profile=>{
    const values=samples.filter(s=>s.profile===profile.name).map(s=>s.lcpMs).sort((a,b)=>a-b);
    return {profile:profile.name,samples:values,minMs:values[0],medianMs:values[1],maxMs:values[2]};
  });
  const result={scope:'actual cold loopback browser timings; not Lighthouse or field data',viewport:{width:390,height:844},profiles,summary,samples};
  write('controlled-mobile-timing.json',result);print('CONTROLLED_MOBILE_SUMMARY',summary);
}
async function accessibility(){
  const browser=await chromium.launch({headless:true,args:flags});
  const axeFile=requireTool.resolve('axe-core/axe.min.js');
  const pa11y=requireTool('pa11y');
  const reports=[];
  try{
    try{await controlledMobileTiming(browser);}catch(error){const message=error instanceof Error?error.message:String(error);write('controlled-mobile-timing-error.json',{message});print('CONTROLLED_MOBILE_UNAVAILABLE',{message});}
    try{await initialCssCoverage(browser);}catch(error){const message=error instanceof Error?error.message:String(error);write('initial-css-coverage-error.json',{message});print('INITIAL_CSS_COVERAGE_UNAVAILABLE',{message});}
    const context=await browser.newContext({viewport:{width:390,height:844}});
    await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    const page=await context.newPage();
    async function scan(name){
      // Inject the trusted, locally installed audit tool via the test driver,
      // not a DOM script tag. Keep the application's CSP enabled throughout.
      await page.evaluate(readFileSync(axeFile,'utf8'));
      const result=await page.evaluate(async()=>window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}}));
      write('axe-'+name+'.json',result);
      const summary={name,violations:result.violations.map(v=>({id:v.id,impact:v.impact,targets:v.nodes.map(n=>n.target)})),incomplete:result.incomplete.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})),passes:result.passes.length};
      reports.push(summary);print('AXE_RESULT',summary);
      if(summary.violations.length)rejectAcceptance('axe:'+name,summary.violations);
    }
    for(const [name,path] of routes){
      try{
        await page.goto(origin+path,{waitUntil:'networkidle'});
        await scan(name);
        await page.screenshot({path:join(output,name+'-390.png')});
      }catch(error){issue('axe-'+name,error);}
      try{
        const result=await pa11y(origin+path,{standard:'WCAG2AA',runners:['htmlcs'],viewport:{width:390,height:844},chromeLaunchConfig:{executablePath:chrome,args:flags,headless:true},timeout:30000,wait:250});
        write('pa11y-'+name+'.json',result);
        const errors=result.issues.filter(x=>x.type==='error');
        if(errors.length)rejectAcceptance('pa11y:'+name,errors);
        print('PA11Y_RESULT',{name,errors:result.issues.filter(x=>x.type==='error').map(x=>({code:x.code,selector:x.selector,message:x.message})),warnings:result.issues.filter(x=>x.type==='warning').length,notices:result.issues.filter(x=>x.type==='notice').length});
      }catch(error){issue('pa11y-'+name,error);}
    }
    try{
      await page.goto(origin+'/',{waitUntil:'networkidle'});
      await page.getByRole('button',{name:'Add Mutton with bone',exact:true}).click();
      await page.getByRole('button',{name:'Review request'}).click();
      await page.getByRole('dialog').waitFor();
      await scan('review');
      await page.screenshot({path:join(output,'review-390.png')});
      // Re-check the destination in view, retain both reports and incomplete results.
      await page.locator('.destination').last().scrollIntoViewIfNeeded();
      await scan('review-destination');
      const contrast=await page.locator('.destination').evaluateAll(nodes=>nodes.map(el=>{const foreground=getComputedStyle(el).color;const backgrounds=[];for(let n=el;n;n=n.parentElement){const css=getComputedStyle(n);backgrounds.push({tag:n.tagName,color:css.backgroundColor,image:css.backgroundImage,opacity:css.opacity});if(css.backgroundColor!=='rgba(0, 0, 0, 0)'&&css.backgroundColor!=='transparent')break;}return {foreground,backgrounds};}));
      print('REVIEW_CONTRAST_EVIDENCE',contrast);
      write('review-destination-contrast.json',contrast);
      await page.getByRole('button',{name:'Check rates and availability'}).click();
      await page.getByRole('link',{name:'Continue with unpriced enquiry'}).waitFor();
      await scan('review-ready-unpriced');
      await page.screenshot({path:join(output,'review-ready-390.png')});
      await page.emulateMedia({reducedMotion:'reduce',forcedColors:'active'});
      await page.screenshot({path:join(output,'review-forced-colors-reduced-motion.png')});
      await page.emulateMedia({reducedMotion:'no-preference',forcedColors:'none'});
      await page.getByRole('button',{name:'Close',exact:true}).click();
      await page.getByRole('dialog').waitFor({state:'hidden'});
      // Scan the actual open detail state; route and review scans do not
      // exercise its header, photograph, quantity controls or disclosure.
      await page.locator('.product-card[data-product="boneless"] .cut-visual').click();
      const detail=page.getByRole('dialog',{name:'Boneless mutton'});
      await detail.waitFor({state:'visible'});
      await detail.locator('.detail-art img').evaluate(img=>img.decode());
      await detail.evaluate(async el=>{await Promise.all(el.getAnimations({subtree:true}).map(a=>a.finished.catch(()=>{})));});
      await scan('detail-approved-photo');
      await page.screenshot({path:join(output,'detail-approved-photo-390.png')});
      await detail.getByRole('button',{name:'Close cut details'}).click();
      await detail.waitFor({state:'hidden'});
      await context.close();
      for(const width of [320,360,390,768,1280,1920]){
        const clean=await browser.newContext({viewport:{width,height:844}});
        await clean.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
        const p=await clean.newPage();
        await p.goto(origin+'/',{waitUntil:'networkidle'});
        await p.screenshot({path:join(output,'home-'+width+'.png')});
        await clean.close();
      }
      const noJS=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});
      await noJS.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
      const p=await noJS.newPage();
      await p.goto(origin+'/');await p.getByRole('link',{name:'Ask on WhatsApp',exact:true}).waitFor();
      await p.screenshot({path:join(output,'home-no-js.png')});
      await noJS.close();
    }catch(error){issue('review-and-visuals',error);}
  }finally{await browser.close();}
  write('axe-summary.json',reports);
  inventory();
  // Preserve exact, public-approved reference bytes with the actual rendered
  // captures. Diagnostic only: no application, timing, or acceptance changes.
  // Never copy arbitrary repository directories or private inputs.
  const boardNames=['moin_mutton_mart_app_concept_board.png','moin_mutton_mart_ux_concept_board.png'];
  const boards=boardNames.map(name=>{
    const source=join('docs','design','approved',name);
    const data=readFileSync(source);
    if(!lstatSync(source).isFile()||data.length>10_000_000||data.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw Error('Invalid approved reference '+name);
    const artifact='reference-'+name;
    writeFileSync(join(output,artifact),data);
    return {source,artifact,bytes:data.length,sha256:createHash('sha256').update(data).digest('hex')};
  });
  write('approved-board-manifest.json',boards);
}
if(mode==='accessibility')await accessibility();
else await laboratory();
write('runner-errors.json',problems);
print('EVIDENCE_SCOPE',{mode,origin,sha:process.env.GITHUB_SHA??null,fixture:'unconfigured loopback build; no production, field INP or physical device claim',runnerErrors:problems.length});
write('acceptance-failures.json',acceptanceFailures);
print('RELEASE_ACCEPTANCE',{mode,passed:problems.length===0&&acceptanceFailures.length===0,failures:acceptanceFailures.length});
if(problems.length||acceptanceFailures.length)process.exitCode=1;
