'use client'
import { useState } from 'react'
import { Download, Printer } from 'lucide-react'
import { Panel, Table, useApp } from './ui'
import { allocated, financials, invoiceShare, purchaseNumber, purchaseStatus, purchaseTotal, received, remaining, type Project } from '../lib/model'

const types=['materialReport','purchaseReport','deliveryReport','financialReport','supplierReport','projectReport']
const escape=(cell:string|number)=>{
  const raw=String(cell)
  const safe=typeof cell==='string'&&/^[\s\uFEFF]*[=+@-]/.test(raw)?"'"+raw:raw
  return '"'+safe.replaceAll('"','""')+'"'
}
export function Reports({project}:{project:Project}){
  const {db,t,name,date,money,num}=useApp()
  const [type,setType]=useState(types[0])
  const purchases=db.purchases.filter(p=>p.project===project.id)
  const reqs=db.requirements.filter(r=>r.project===project.id)
  const f=financials(db,project.id)
  let headers:string[]=[]
  let rows:(string|number)[][]=[]
  if(type==='materialReport'){
    headers=['material','category','spec','unit','requiredQty','needed']
    rows=reqs.map(r=>{const m=db.materials.find(x=>x.id===r.material)!;return [name(m.name),t(m.category),name(m.spec),t(m.unit),num(r.qty),date(r.needed)]})
  } else if(type==='purchaseReport'){
    headers=['purchase','supplier','material','quantity','unitPrice','total','status']
    rows=purchases.flatMap(p=>p.lines.map((l,i)=>[purchaseNumber(p.id),name(db.suppliers.find(s=>s.id===p.supplier)!.name),name(db.materials.find(m=>m.id===l.material)!.name),num(l.qty),money(l.price),i===0?money(purchaseTotal(p).total):'',t(purchaseStatus(db,p))]))
  } else if(type==='deliveryReport'){
    headers=['purchase','material','expected','orderedQty','receivedQty','remainingQty','status']
    rows=purchases.flatMap(p=>p.lines.map(l=>[purchaseNumber(p.id),name(db.materials.find(m=>m.id===l.material)!.name),date(p.expected),num(l.qty),num(received(db,p.id,l.id)),num(remaining(db,p,l)),t(purchaseStatus(db,p))]))
  } else if(type==='financialReport'){
    headers=['name','sum']
    rows=[[t('budget'),money(f.planned)],[t('committed'),money(f.committed)],[t('invoiced'),money(f.invoiced)],[t('paid'),money(f.paid)],[t('outstanding'),money(f.outstanding)],[t('uncommitted'),money(f.uncommitted)]]
  } else if(type==='supplierReport'){
    headers=['supplier','purchases','committed','outstanding','contact']
    rows=[...new Set(purchases.map(p=>p.supplier))].map(key=>{
      const s=db.suppliers.find(x=>x.id===key)!
      const ps=purchases.filter(p=>p.supplier===key)
      const outstanding=db.invoices.filter(i=>i.supplier===key).reduce((sum,i)=>sum+invoiceShare(i,allocated(db,i.id),l=>l.project===project.id).outstanding,0)
      return [name(s.name),ps.length,money(ps.reduce((sum,p)=>sum+purchaseTotal(p).total,0)),money(outstanding),s.contact]
    })
  } else {
    headers=['name','details']
    rows=[[t('project'),name(project.name)],[t('location'),name(project.location)],[t('status'),t(project.status)],[t('budget'),money(project.budget)],[t('committed'),money(f.committed)],[t('receivedQty'),purchases.filter(p=>purchaseStatus(db,p)==='delivered').length+' / '+purchases.length+' '+t('purchases')],[t('materials'),reqs.length]]
  }
  function download(){
    const csv=[headers.map(t),...rows].map(row=>row.map(escape).join(',')).join('\r\n')
    const url=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}))
    const link=document.createElement('a')
    link.href=url;link.download=type+'-'+project.id+'.csv';link.click()
    setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  return <div className="report-body"><div className="list-tools report-tools"><select aria-label={t('reports')} value={type} onChange={e=>setType(e.target.value)}>{types.map(k=><option value={k} key={k}>{t(k)}</option>)}</select><button className="button outline" onClick={()=>window.print()}><Printer size={16}/>{t('print')}</button><button className="button primary" onClick={download}><Download size={16}/>{t('export')}</button></div><Panel title={t(type)} description={name(project.name)+(type==='financialReport'?' · '+t('financeDefinition'):'')}><Table head={headers.map(t)} rows={rows.map((cells,i)=>({key:String(i),cells}))}/></Panel></div>
}
