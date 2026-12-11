import {DAYS,openingStatus,minutesToClose} from '../lib/shop/hours';
// Live open/closed pill. Static hours text stays if anything here fails.
for(const pill of document.querySelectorAll<HTMLElement>('.status-pill')){
  const text=pill.querySelector<HTMLElement>('span');
  if(!text)continue;
  try{
    const data=pill.dataset.hours??'';
    // Compact form "start-end": the same single window every weekday, no exceptions.
    const m=/^(\d+)-(\d+)$/.exec(data);
    const hours=m?{weekly:Object.fromEntries(DAYS.map(d=>[d,[{start:+m[1],end:+m[2]}]])),exceptions:{}}:JSON.parse(data||'null');
    const label=text.textContent??'';
    const render=()=>{
      const now=new Date(),state=openingStatus(hours,now),left=minutesToClose(hours,now);
      const soon=state==='open'&&left!==null&&left<45;
      pill.dataset.state=soon?'soon':state;
      text.textContent=soon?'Closing in '+left+' min':state==='open'?'Open now · '+label:state==='closed'?'Closed now · '+label:label;
    };
    render();
    window.setInterval(render,60000);
  }catch{/* keep the static hours label */}
}
