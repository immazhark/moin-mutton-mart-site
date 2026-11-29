import {chromium} from '@playwright/test';
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync,readFileSync,readdirSync,lstatSync} from 'node:fs';
import {join,relative,isAbsolute} from 'node:path';
import {execFileSync} from 'node:child_process';
import {gzipSync} from 'node:zlib';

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
const routes=[['home','/'],['privacy','/privacy/'],['admin-unconfigured','/admin/'],['not-found-template','/404.html']];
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
      execFileSync(join(tools,'node_modules','.bin','lighthouse'),args,{stdio:'inherit',timeout:120000,env:{...process.env,CHROME_PATH:chrome}});
      const report=JSON.parse(readFileSync(destination,'utf8'));
      if(report.runtimeError)throw Error(report.runtimeError.message||'Lighthouse runtime error');
      const metric=id=>report.audits[id]?.numericValue??null;
      const summary={route:name,mode,version:report.lighthouseVersion,scores:Object.fromEntries(Object.entries(report.categories).map(([key,value])=>[key,value.score===null?null:Math.round(value.score*100)])),metrics:{lcpMs:metric('largest-contentful-paint'),cls:metric('cumulative-layout-shift'),tbtMs:metric('total-blocking-time'),fcpMs:metric('first-contentful-paint'),serverResponseMs:metric('server-response-time'),inpMs:null},failedAudits:Object.values(report.audits).filter(x=>x.score!==null&&x.score<1&&x.scoreDisplayMode!=='informative').map(x=>({id:x.id,score:x.score}))};
      print('LIGHTHOUSE_RESULT',summary);
      if(name==='home'){
        // Report bounded actual Lighthouse insight payloads; retain full JSON in artifacts.
        for(const id of ['lcp-breakdown-insight','lcp-discovery-insight','render-blocking-insight','image-delivery-insight']){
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
async function accessibility(){
  const browser=await chromium.launch({headless:true,args:flags});
  const axeFile=requireTool.resolve('axe-core/axe.min.js');
  const pa11y=requireTool('pa11y');
  const reports=[];
  try{
    try{await initialCssCoverage(browser);}catch(error){const message=error instanceof Error?error.message:String(error);write('initial-css-coverage-error.json',{message});print('INITIAL_CSS_COVERAGE_UNAVAILABLE',{message});}
    const context=await browser.newContext({viewport:{width:390,height:844}});
    await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    const page=await context.newPage();
    async function scan(name){
      await page.addScriptTag({path:axeFile});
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
      await page.getByRole('button',{name:'Check latest rates & availability'}).click();
      await page.getByRole('link',{name:'Continue as unpriced enquiry'}).waitFor();
      await scan('review-ready-unpriced');
      await page.screenshot({path:join(output,'review-ready-390.png')});
      await page.emulateMedia({reducedMotion:'reduce',forcedColors:'active'});
      await page.screenshot({path:join(output,'review-forced-colors-reduced-motion.png')});
      await page.emulateMedia({reducedMotion:'no-preference',forcedColors:'none'});
      await page.getByRole('button',{name:'Close',exact:true}).click();
      await page.getByRole('dialog').waitFor({state:'hidden'});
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
}
if(mode==='accessibility')await accessibility();
else await laboratory();
write('runner-errors.json',problems);
print('EVIDENCE_SCOPE',{mode,origin,sha:process.env.GITHUB_SHA??null,fixture:'unconfigured loopback build; no production, field INP or physical device claim',runnerErrors:problems.length});
write('acceptance-failures.json',acceptanceFailures);
print('RELEASE_ACCEPTANCE',{mode,passed:problems.length===0&&acceptanceFailures.length===0,failures:acceptanceFailures.length});
if(problems.length||acceptanceFailures.length)process.exitCode=1;
