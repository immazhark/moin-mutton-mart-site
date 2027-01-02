import {useEffect,useRef,useState} from 'react';
import {Icon} from './OwnerParts';
import {rateUnit,rupees,type Acknowledgement,type DraftReview} from '../lib/catalogue/owner-review';

const Change=({from,to}:{from:string;to:string})=><><span>{from}</span><span aria-hidden="true"> → </span><span className="sr-only"> changes to </span><strong>{to}</strong></>;
/** The step between the draft and the audited save. Closing it changes nothing; a new review starts with empty boxes. */
export default function OwnerReview({review,busy,onSave,onClose}:{review:DraftReview;busy:boolean;onSave:()=>void;onClose:()=>void}){
  const ref=useRef<HTMLDialogElement>(null);
  const [ticked,setTicked]=useState<Acknowledgement[]>([]);
  useEffect(()=>{ref.current?.showModal();},[]);
  const {items,acknowledge}=review;
  const count=items.length+Number(review.acceptingRequests!==null)+Number(review.showPrices!==null);
  const open=acknowledge.length-ticked.length;
  const marked=items.filter(item=>item.mark),others=items.filter(item=>!item.mark);
  const box=(key:Acknowledgement,label:string)=><label className="owner-toggle owner-confirm"><input type="checkbox" checked={ticked.includes(key)} onChange={e=>setTicked(e.target.checked?[...ticked,key]:ticked.filter(k=>k!==key))}/> {label}</label>;
  const list=(rows:typeof items)=><ul className="owner-changes">{rows.map(({product,rate,mark,sees,changes})=><li key={product.id}>
    <h4>{product.name}</h4>
    {rate&&<p className="owner-change-rate"><small>Rate ({rateUnit(product)})</small> <Change from={rupees(rate.from)} to={rupees(rate.to)}/>{rate.size&&<em>{rate.size}</em>}</p>}
    {mark&&<p className="owner-mark"><Icon name="warning"/>{mark}</p>}
    {changes.map(change=><p key={change.label}><small>{change.label}</small> <Change from={change.from} to={change.to}/></p>)}
    {(rate||mark)&&<small className="owner-sees">Customers will see: <b>{sees}</b></small>}
  </li>)}</ul>;
  return <dialog ref={ref} className="owner-review" aria-labelledby="owner-review-title" onClose={onClose}>
    <header><h2 id="owner-review-title">Check before you save</h2><p>{count===1?'1 change. ':count+' changes. '}Nothing is published until you select Save now.</p></header>
    <div className="owner-review-body">
      {review.acceptingRequests!==null&&<section className="owner-impact"><h3>Customer requests</h3><p><Change from={review.acceptingRequests?'Closed':'Open'} to={review.acceptingRequests?'Open':'Closed'}/></p><p>{review.acceptingRequests?'Customers can add cuts to a basket and send you a request.':'Customers can look at the range, but they cannot send a request.'}</p>{review.acceptingRequests&&box('requests','I want to open customer requests')}</section>}
      {review.showPrices!==null&&<section className="owner-impact"><h3>Saved rates</h3><p><Change from={review.showPrices?'Hidden':'Shown'} to={review.showPrices?'Shown':'Hidden'}/></p><p>{review.visibleRates===1?'1 cut shows its rate':review.visibleRates+' cuts show their rate'} to customers after this save.</p>{review.showPrices&&box('prices','I want customers to see the saved rates')}</section>}
      {marked.length>0&&<section className="owner-marked"><h3>Check {marked.length===1?'this change':'these '+marked.length+' changes'}</h3>{list(marked)}{box('rates',marked.length===1?'I checked this change. It is correct.':'I checked these '+marked.length+' changes. They are correct.')}</section>}
      {others.length>0&&<section><h3>{marked.length?'Other changes':'Changes'}</h3>{list(others)}</section>}
    </div>
    <footer><p>{open?'Tick '+(open===1?'the box':'the '+open+' boxes')+' above to save.':'All changes publish together.'}</p>
      <button type="button" className="owner-secondary" onClick={()=>ref.current?.close()}>Back to editing</button>
      <button type="button" className="owner-primary" disabled={open>0||busy} onClick={()=>{ref.current?.close();onSave();}}><Icon name="save"/>Save now</button></footer>
  </dialog>;
}
