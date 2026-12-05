'use client'
import { createContext, useContext, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, ChevronRight, CircleDot, File, Search, X } from 'lucide-react'
import type { Lang, Model, Link, Label } from '../lib/model'
import { value } from '../lib/model'
import { compact, formatDate, price, translate, number } from '../lib/i18n'

export type Page = 'overview'|'projects'|'materials'|'suppliers'|'documents'|'settings'|'alerts'
export type Route = { page:Page; id?:string; tab?:string; record?:string }
export type Action = { kind:string; project?:string; purchase?:string; material?:string; supplier?:string; invoice?:string; document?:string; sample?:string; newProject?:boolean }
export type Save = (change:(current:Model)=>Model,original?:{id:string;blob:Blob}, target?:Route)=>Promise<void>
type Workspace = {
  db:Model; lang:Lang; route:Route; go:(r:Route)=>void; act:(a:Action)=>void; setLang:(l:Lang)=>void; save:Save;
}
export const Context = createContext<Workspace | null>(null)
export function useApp() {
  const app=useContext(Context)
  if (!app) throw new Error('Workspace context unavailable')
  const {lang}=app
  return {...app,t:(k:string)=>translate(lang,k),name:(v:Label)=>value(v,lang),money:(n:number)=>price(n,lang),short:(n:number)=>compact(n,lang),num:(n:number)=>number(n,lang),date:(d:string)=>formatDate(d,lang)}
}
export function Badge({status}:{status:string}) {
  const {t}=useApp()
  return <span className={`badge badge-${status}`}><span/>{t(status)}</span>
}
export function Heading({title,description,actions,back}:{title:string;description?:string;actions?:ReactNode;back?:Route}) {
  const {go,t}=useApp()
  return <header className="page-heading"><div>{back&&<button className="back" onClick={()=>go(back)}><ArrowLeft size={15}/>{t(back.page)}</button>}<h1>{title}</h1>{description&&<p>{description}</p>}</div>{actions&&<div className="heading-actions">{actions}</div>}</header>
}
export function Panel({title,description,action,children,className=''}:{title?:string;description?:string;action?:ReactNode;children:ReactNode;className?:string}) {
  return <section className={'panel '+className}>{(title||description||action)&&<div className="panel-head"><div>{title&&<h2>{title}</h2>}{description&&<p>{description}</p>}</div>{action}</div>}{children}</section>
}
export function Empty({title,children}:{title?:string;children?:ReactNode}) {
  const {t}=useApp()
  return <div className="empty"><CircleDot size={23}/><p>{title||t('empty')}</p>{children}</div>
}
export function Table({head,rows,empty}:{head:string[];rows:{key:string;cells:ReactNode[];open?:()=>void}[];empty?:string}) {
  return rows.length ? <div className="table-scroll"><table><thead><tr>{head.map((h,i)=><th key={i} scope="col">{h}</th>)}{rows.some(r=>r.open)&&<th aria-label="Open"/>}</tr></thead><tbody>{rows.map(r=><tr key={r.key} className={r.open?'table-click':''} onClick={r.open}>{r.cells.map((c,i)=><td key={i}>{i===0&&r.open?<button className="table-link" onClick={e=>{e.stopPropagation();r.open?.()}}>{c}</button>:c}</td>)}{rows.some(r=>r.open)&&<td className="table-chevron">{r.open&&<ChevronRight size={15}/>}</td>}</tr>)}</tbody></table></div> : <Empty title={empty}/>
}
export function TextAction({children,onClick}:{children:ReactNode;onClick:()=>void}) {
  return <button className="text-action" onClick={onClick}>{children}<ArrowRight size={15}/></button>
}
export function SearchBox({query,setQuery,global=false}:{query:string;setQuery:(v:string)=>void;global?:boolean}) {
  const {t}=useApp()
  return <label className="search-input"><Search size={17}/><input aria-label={t('search')} placeholder={t(global?'searchAll':'searchList')} autoFocus={global} value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button type="button" className="icon-button" aria-label={t('clear')} onClick={()=>setQuery('')}><X size={14}/></button>}</label>
}
export function Matches({links}:{links:Link[]}) {
  const {db,go,t,name,lang}=useApp()
  return <div className="chips">{links.map(link=>{
    const entity=link.entity
    if (entity==='project'||entity==='material'||entity==='supplier') {
      const list=entity==='project'?db.projects:entity==='material'?db.materials:db.suppliers
      return <button type="button" className="chip" key={entity+link.id} onClick={()=>go({page:entity==='project'?'projects':entity==='material'?'materials':'suppliers',id:link.id})}>{name(list.find(x=>x.id===link.id)?.name??t(entity))}</button>
    }
    const invoice=db.invoices.find(x=>x.id===link.id)
    const purchase=db.purchases.find(x=>x.id===(entity==='purchase'?link.id:invoice?.lines[0]?.purchase))
    const payment=db.payments.find(x=>x.id===link.id)
    const project=invoice?.lines[0]?.project??db.invoices.find(i=>i.id===payment?.allocations[0]?.invoice)?.lines[0]?.project
    if (purchase) return <button type="button" className="chip" key={entity+link.id} onClick={()=>go({page:'projects',id:purchase.project,tab:'purchases',record:purchase.id})}>{entity==='invoice'?invoice?.number:'PO-'+link.id.slice(0,8).toUpperCase()}</button>
    if (project) return <button type="button" className="chip" key={entity+link.id} onClick={()=>go({page:'projects',id:project,tab:'purchases'})}>{invoice?.number||payment?.reference||t(entity)}</button>
    return <span className="chip" key={entity+link.id}>{lang==='hy'?t(entity):entity}</span>
  })}</div>
}
export function DocList({links}:{links:Link[]}) {
  const {db,t,go,date}=useApp()
  const docs=db.documents.filter(d=>d.links.some(l=>links.some(x=>l.id===x.id&&l.entity===x.entity)))
  return <Panel title={t('linkedDocs')}><Table head={[t('document'),t('fileType'),t('date'),t('status')]} rows={docs.map(d=>({key:d.id,open:()=>go({page:'documents',id:d.id}),cells:[<span className="cell-icon" key="file"><File size={17}/>{d.name}</span>,t(d.type),date(d.date),<Badge key="status" status={d.status}/>]}))}/></Panel>
}
export const matchText = (query:string,...values:unknown[]) => JSON.stringify(values).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())
