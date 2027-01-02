import {DAYS,openingStatus,minutesToClose} from '../lib/shop/hours';
// Live open/closed pill. Static hours text stays if anything here fails.
for(const pill of document.querySelectorAll<HTMLElement>('.status-pill')){
  const title=pill.querySelector('strong'),detail=pill.querySelector('small');
  if(!title||!detail)continue;
  try{
    const data=pill.dataset.hours??'';
    // Compact form "start-end": the same single window every weekday, no exceptions.
    const m=/^(\d+)-(\d+)$/.exec(data);
    const hours=m?{weekly:Object.fromEntries(DAYS.map(d=>[d,[{start:+m[1],end:+m[2]}]])),exceptions:{}}:JSON.parse(data||'null');
    const label=detail.textContent??'',clock=label.split(/ – | daily/);
    const render=()=>{
      const now=new Date(),state=openingStatus(hours,now),left=minutesToClose(hours,now);
      const soon=state==='open'&&left!==null&&left<45;
      pill.dataset.state=soon?'soon':state;
      if(state==='unknown')return;
      title.textContent=soon?'Closing in '+left+' min':state==='open'?'Open now':'Closed now';
      // One daily window has one next change; other timetables keep their own words.
      detail.textContent=!m?label:state==='open'?'Until '+clock[1]:'Opens at '+clock[0];
    };
    render();
    window.setInterval(render,60000);
  }catch{/* keep the static hours label */}
}
