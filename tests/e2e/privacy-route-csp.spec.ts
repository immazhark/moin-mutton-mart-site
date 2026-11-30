import {test,expect} from '@playwright/test';

for(const path of ['/privacy/','/privacy/index.html']){
  test(path+' enforces local scripts and styles, blocks remote resources and preserves basket clearing',async({page})=>{
    await page.addInitScript(()=>localStorage.setItem('moin-request-v2','test fixture'));
    const response=await page.goto(path);
    const policy=response?.headers()['content-security-policy']??'';
    expect(policy).toContain("default-src 'none'");
    expect(policy).toContain("script-src 'self'");
    expect(policy).toContain("connect-src 'none'");
    expect(policy).toContain("style-src-attr 'none'");
    const clear=page.getByRole('button',{name:'Clear saved basket'});
    await expect(clear).toBeEnabled();
    await clear.click();
    await expect(page.getByRole('status')).toHaveText('Saved basket cleared on this browser.');
    expect(await page.evaluate(()=>localStorage.getItem('moin-request-v2'))).toBeNull();
    const result=await page.evaluate(async()=>{
      const violations:string[]=[];
      const observe=(event:SecurityPolicyViolationEvent)=>{
        if(event.disposition==='enforce')violations.push(event.effectiveDirective);
      };
      document.addEventListener('securitypolicyviolation',observe);
      const script=document.createElement('script');
      script.textContent="document.documentElement.dataset.injected='yes'";
      document.head.append(script);
      const style=document.createElement('style');
      style.textContent='body{outline:10px solid red}';
      document.head.append(style);
      let blocked=false;
      try{await fetch('/robots.txt');}catch{blocked=true;}
      await new Promise(resolve=>setTimeout(resolve,100));
      document.removeEventListener('securitypolicyviolation',observe);
      return {injected:document.documentElement.dataset.injected??null,blocked,violations};
    });
    expect(result.injected).toBeNull();
    expect(result.blocked).toBe(true);
    expect(result.violations).toContain('script-src-elem');
    expect(result.violations).toContain('style-src-elem');
    expect(result.violations).toContain('connect-src');
    await expect(page.getByRole('heading',{level:1})).toBeVisible();
  });
}
