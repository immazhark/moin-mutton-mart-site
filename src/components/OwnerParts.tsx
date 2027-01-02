import type {ReactNode,Ref} from 'react';

// Moin Precision line glyphs: 32-unit grid, one weight. Inline, as the cut marks are: they take the colour of the text in every
// state, need no file, and so cannot blink on hover or fail to load on a phone that goes offline.
const glyphs={
  'arrow-left':'M28 16H5m9-9-9 9 9 9',
  campaign:'M4 4h12l12 12-12 12L4 16ZM10 10h.01',
  'chevron-down':'m7 12 9 9 9-9',
  edit:'M5 27l1-6L21 6l5 5-15 15-6 1ZM17 10l5 5',
  error:'M16 4a12 12 0 1 0 0 24 12 12 0 0 0 0-24ZM11.5 11.5l9 9m0-9-9 9',
  export:'M16 4v16m-7-7 7 7 7-7M5 22v6h22v-6',
  inventory:'M4 10 16 4l12 6v13l-12 6-12-6V10Zm0 0 12 6 12-6M16 16v13',
  offline:'M5 5l22 22M3 13a19 19 0 0 1 7-4.5M15 7.5a19 19 0 0 1 14 5.5M8 18.5a12 12 0 0 1 6-3.2M22 16.8a12 12 0 0 1 2 1.7M13 23.5a5 5 0 0 1 6 0M16 28h.01',
  plus:'M16 5v22M5 16h22',
  refresh:'M27 16a11 11 0 1 1-3.5-8L27 11M27 4v7h-7',
  save:'M5 5h17l5 5v17H5V5ZM10 5v7h10V5M10 27v-9h12v9',
  search:'M13.5 4a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19ZM20.5 20.5l8 8',
  shield:'M16 3l11 4v8c0 7-5 11.5-11 14C10 26.5 5 22 5 15V7l11-4ZM11 15.5l4 4 7-7.5',
  'sign-out':'M13 5H5v22h8M12 16h16m-7-7 7 7-7 7',
  success:'M16 4a12 12 0 1 0 0 24 12 12 0 0 0 0-24ZM10.5 16.5l4 4 7.5-8.5',
  trash:'M4 8h24M11 8V4h10v4M7 8l2 20h14l2-20M13 13v10m6-10v10',
  upload:'M16 20V4m-7 7 7-7 7 7M5 22v6h22v-6',
  warning:'M16 4 30 28H2L16 4ZM16 12v8M16 24h.01',
};
export type IconName=keyof typeof glyphs;
/** Always decorative: the control has the name. */
export function Icon({name,size=20}:{name:IconName;size?:number}){return <svg className={'oi oi-'+name} width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={glyphs[name]}/></svg>;}

/** One line at every width: the state or the last result, then the actions. Not a live region: the notice above announces. */
export function SaveBar({icon,text,children,ref}:{icon:IconName;text:string;children:ReactNode;ref?:Ref<HTMLDivElement>}){
  return <div className="owner-save" role="group" aria-label="Save" tabIndex={-1} ref={ref}><p className="owner-save-state"><Icon name={icon}/><span>{text}</span></p>{children}</div>;
}
