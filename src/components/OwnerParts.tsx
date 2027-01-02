import type {ReactNode,Ref} from 'react';

/** Signature Hardware file, chosen with its states in owner.css. Always decorative: the control has the name. */
export function Icon({name}:{name:string}){return <span className={'oi oi-'+name} aria-hidden="true"></span>;}

/** One line at every width: the state or the last result, then the actions. Not a live region: the notice above announces. */
export function SaveBar({icon,text,children,ref}:{icon:string;text:string;children:ReactNode;ref?:Ref<HTMLDivElement>}){
  return <div className="owner-save" role="group" aria-label="Save" tabIndex={-1} ref={ref}><p className="owner-save-state"><Icon name={icon}/><span>{text}</span></p>{children}</div>;
}
