import {test,expect,type Locator} from '@playwright/test';
import {cutNote} from '../support/cut-note';

// Native focus must scroll the target clear of fixed navigation and sticky
// modal chrome. Test the actual hit-tested rectangle, not a CSS assumption.
async function clearFocus(control:Locator){
  await control.focus();
  await expect(control).toBeFocused();
  await expect.poll(()=>control.evaluate(el=>{
    const r=el.getBoundingClientRect();
    if(r.width<=0||r.height<=0||r.top<0||r.bottom>innerHeight+1||r.left<0||r.right>innerWidth+1)return false;
    const points=[[r.left+r.width/2,r.top+Math.min(6,r.height/4)],[r.left+r.width/2,r.top+r.height/2],[r.left+r.width/2,r.bottom-Math.min(6,r.height/4)]];
    return points.every(([x,y])=>{const hit=document.elementFromPoint(x,y);return !!hit&&(hit===el||el.contains(hit));});
  }),{message:'Focused target must be visible and clear of fixed/sticky chrome'}).toBe(true);
}

for(const {width,height,scale} of [{width:390,height:844,scale:100},{width:320,height:700,scale:200},{width:844,height:390,scale:100}]){
  test('contact, FAQ and review focus stay unobscured at '+width+'x'+height+' / '+scale+'%',async({page})=>{
    await page.setViewportSize({width,height});
    await page.goto('/');
    const add=page.getByRole('button',{name:'Add Mutton with bone',exact:true});
    await expect(add).toBeEnabled();
    if(scale===200)await page.evaluate(()=>document.documentElement.style.setProperty('font-size','200%','important'));
    await clearFocus(page.getByRole('link',{name:'Message the shop on WhatsApp',exact:true}));
    await clearFocus(page.locator('.visit-actions a[href="tel:+918143730054"]'));
    await clearFocus(page.locator('.visit-actions a').last());
    const question=page.locator('.order-guide summary').last();
    await clearFocus(question);
    await page.keyboard.press('Enter');
    await expect(question.locator('..')).toHaveAttribute('open','');
    await clearFocus(add);
    await page.keyboard.press('Enter');
    const review=page.getByRole('button',{name:'Review request'});
    await clearFocus(review);
    await page.keyboard.press('Enter');
    const sheet=page.getByRole('dialog',{name:'Your request'});
    await expect(sheet).toBeVisible();
    await clearFocus((await cutNote(sheet)));
    await clearFocus(sheet.getByRole('button',{name:'Delivery Ask the shop if it can deliver to you',exact:true}));
    await clearFocus(sheet.locator('.note:not(.cut-note) summary'));
    await clearFocus(sheet.getByRole('button',{name:'Check rates and availability'}));
    await page.keyboard.press('Enter');
    await clearFocus(sheet.getByRole('link',{name:'Continue with unpriced enquiry'}));
    await page.keyboard.press('Escape');
    await expect(sheet).not.toBeVisible();
    await expect(review).toBeFocused();
  });
}
