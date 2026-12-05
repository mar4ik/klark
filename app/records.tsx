'use client'
import { useState } from 'react'
import { ArrowRight, Building2, FileUp, MapPin, Package, Plus, ShoppingCart, Sparkles, Truck } from 'lucide-react'
import { Badge, DocList, Empty, Heading, Panel, SearchBox, Table, TextAction, matchText, useApp } from './ui'
import { FinanceMetrics } from './dashboard'
import { Reports } from './reports'
import { Documents } from './documents'
import { allocated, balance, days, financials, history, invoiceShare, purchaseNumber, purchaseStatus, purchaseTotal, received, remaining, shift, type Project, type Purchase } from '../lib/model'
import { categories } from '../lib/seed'

export function PurchaseTable({purchases}:{purchases:Purchase[]}) {
  const {t,db,go,route,name,date,money}=useApp()
  return <Table head={[t('purchase'),t(route.page==='suppliers'?'project':'supplier'),t('orderDate'),t('expected'),t('sum'),t('status')]} rows={[...purchases].sort((a,b)=>b.date.localeCompare(a.date)).map(p=>({key:p.id,open:()=>go({page:'projects',id:p.project,tab:'purchases',record:p.id}),cells:[purchaseNumber(p.id),route.page==='suppliers'?name(db.projects.find(x=>x.id===p.project)?.name??'—'):name(db.suppliers.find(x=>x.id===p.supplier)?.name??'—'),date(p.date),date(p.expected),money(purchaseTotal(p).total),<Badge key="status" status={purchaseStatus(db,p)}/>]}))}/>
}
function Ledger({project, purchase, supplier}:{project?:string;purchase?:string;supplier?:string}) {
  const {db,t,date,money,act}=useApp()
  const includes=(l:{project:string;purchase:string})=>(!project||l.project===project)&&(!purchase||l.purchase===purchase)
  const invoices=db.invoices.filter(i=>(!supplier||i.supplier===supplier)&&i.lines.some(includes))
  const payments=db.payments.filter(p=>p.allocations.some(a=>invoices.some(i=>i.id===a.invoice)))
  return <div className="section-stack">
    <Panel title={t('invoices')} action={<button className="button outline compact-button" onClick={()=>act({kind:'newInvoice',project,purchase,supplier})}><Plus size={15}/>{t('newInvoice')}</button>}><Table head={[t('invoiceNumber'),t('date'),t('invoiced'),t('paid'),t('balance')]} rows={invoices.map(i=>{const share=invoiceShare(i,allocated(db,i.id),includes);return {key:i.id,cells:[i.number,date(i.date),money(share.invoiced),money(share.paid),money(share.outstanding)]}})}/></Panel>
    <Panel title={t('payments')} action={<button className="button outline compact-button" onClick={()=>act({kind:'newPayment',project,purchase,supplier})}><Plus size={15}/>{t('newPayment')}</button>}><Table head={[t('reference'),t('date'),t('invoices'),t('sum')]} rows={payments.map(p=>({key:p.id,cells:[p.reference||p.id.slice(0,8),date(p.date),p.allocations.filter(a=>invoices.some(i=>i.id===a.invoice)).map(a=>invoices.find(i=>i.id===a.invoice)?.number).join(', '),money(p.allocations.filter(a=>invoices.some(i=>i.id===a.invoice)).reduce((s,a)=>s+a.amount,0))]}))}/></Panel>
  </div>
}
export function Projects(){
  const {db,t,go,route,act,name,money}=useApp()
  const [query,setQuery]=useState('')
  const [filter,setFilter]=useState('all')
  const project=db.projects.find(p=>p.id===route.id)
  if(project) return <ProjectWorkspace project={project}/>
  if(route.tab==='balances') return <><Heading title={t('outstanding')} back={{page:'overview'}}/><FinanceMetrics/><Ledger/></>
  const filtered=db.projects.filter(p=>(filter==='all'||p.status===filter)&&matchText(query,p.name,p.location))
  return <>
    <Heading title={t('projects')} description={t('projectsCopy')} actions={<><button className="button outline" onClick={()=>act({kind:'upload',newProject:true})}><FileUp size={16}/>{t('documentProject')}</button><button className="button primary" onClick={()=>act({kind:'newProject'})}><Plus size={17}/>{t('newProject')}</button></>}/>
    <div className="list-tools"><SearchBox query={query} setQuery={setQuery}/><select aria-label={t('status')} value={filter} onChange={e=>setFilter(e.target.value)}>{['all','active','planned','completed'].map(s=><option key={s} value={s}>{t(s)}</option>)}</select><button className="button ghost" onClick={()=>act({kind:'upload',sample:'estimate',newProject:true})}><Sparkles size={16}/>{t('importEstimate')}</button></div>
    <div className="project-cards">{filtered.map((p,i)=>{
      const f=financials(db,p.id);const percent=p.budget?Math.round(100*f.committed/p.budget):0
      return <button className="project-card" key={p.id} onClick={()=>go({page:'projects',id:p.id})}><span className="project-card-top"><span className={'tile-icon tone-'+['sage','slate','amber','violet'][i%4]}><Building2 size={22}/></span><Badge status={p.status}/></span><strong>{name(p.name)}</strong><span className="muted location"><MapPin size={15}/>{name(p.location)||'—'}</span><span className="project-card-money"><span>{t('budget')}</span><b>{money(p.budget)}</b></span><span className="progress-track"><span style={{width:Math.min(100,percent)+'%'}}/></span><span className="project-card-footer"><small>{percent}% {t('ofBudget')}</small><ArrowRight size={17}/></span></button>
    })}</div>
    {!filtered.length&&<Empty title={t('noResults')}/>}
  </>
}

function ProjectWorkspace({project:p}:{project:Project}) {
  const {db,route,t,name,go,act,num,date}=useApp()
  const tabs=['overview','materials','purchases','documents','reports']
  const tab=tabs.includes(route.tab??'')?route.tab:'overview'
  const purchases=db.purchases.filter(x=>x.project===p.id)
  const requirements=db.requirements.filter(r=>r.project===p.id)
  const selected=purchases.find(x=>x.id===route.record)
  const projectLinks=[{entity:'project' as const,id:p.id}]
  if(selected) return <PurchaseWorkspace purchase={selected}/>
  return <>
    <Heading title={name(p.name)} description={name(p.location)} back={{page:'projects'}} actions={<><Badge status={p.status}/><button className="button primary" onClick={()=>act({kind:tab==='materials'?'requirement':tab==='documents'?'upload':'newPurchase',project:p.id})}><Plus size={17}/>{t(tab==='materials'?'requirement':tab==='documents'?'upload':'newPurchase')}</button></>}/>
    <div className="tabs">{tabs.map(k=><button key={k} className={tab===k?'selected':''} onClick={()=>go({page:'projects',id:p.id,tab:k})}>{t(k)}</button>)}</div>
    {tab==='overview'&&<><FinanceMetrics project={p.id}/><div className="section-stack">
      <Panel title={t('upcomingDeliveries')}><PurchaseTable purchases={purchases.filter(x=>purchaseStatus(db,x)!=='delivered')}/></Panel>
      <Panel title={t('recentPurchases')} action={<TextAction onClick={()=>go({page:'projects',id:p.id,tab:'purchases'})}>{t('viewAll')}</TextAction>}><PurchaseTable purchases={[...purchases].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5)}/></Panel>
      <DocList links={projectLinks}/></div></>}
    {tab==='materials'&&<Panel title={t('requirements')}><Table head={[t('material'),t('requiredQty'),t('orderedQty'),t('receivedQty'),t('needed')]} rows={requirements.map(r=>{
      const m=db.materials.find(x=>x.id===r.material)
      const ordered=purchases.flatMap(purchase=>purchase.lines.filter(l=>l.material===r.material).map(l=>[l.qty,received(db,purchase.id,l.id)]))
      return {key:r.id,open:()=>go({page:'materials',id:r.material}),cells:[name(m?.name??'—'),num(r.qty)+' '+t(m?.unit??''),num(ordered.reduce((s,a)=>s+a[0],0)),num(ordered.reduce((s,a)=>s+a[1],0)),date(r.needed)]}
    })}/></Panel>}
    {tab==='purchases'&&<div className="section-stack"><Panel title={t('purchases')}><PurchaseTable purchases={purchases}/></Panel><Ledger project={p.id}/></div>}
    {tab==='documents'&&<Documents project={p.id}/>}
    {tab==='reports'&&<Reports project={p}/>}
  </>
}

function PurchaseWorkspace({purchase:p}:{purchase:Purchase}) {
  const {db,t,name,date,money,num,act,go}=useApp()
  const project=db.projects.find(x=>x.id===p.project)
  const supplier=db.suppliers.find(x=>x.id===p.supplier)
  const totals=purchaseTotal(p)
  const deliveries=db.deliveries.filter(d=>d.purchase===p.id)
  const invoices=db.invoices.filter(i=>i.lines.some(l=>l.purchase===p.id))
  const payments=db.payments.filter(pay=>pay.allocations.some(a=>invoices.some(i=>i.id===a.invoice)))
  const stats=[{key:'subtotal',value:totals.subtotal},{key:'discount',value:totals.discount},{key:'tax',value:totals.tax},{key:'total',value:totals.total}]
  return <>
    <Heading title={purchaseNumber(p.id)} description={[name(project?.name??''),name(supplier?.name??''),date(p.date)].filter(Boolean).join(' · ')} back={{page:'projects',id:p.project,tab:'purchases'}} actions={<><Badge status={purchaseStatus(db,p)}/><button className="button outline" onClick={()=>act({kind:'upload',project:p.project,purchase:p.id,supplier:p.supplier})}><FileUp size={16}/>{t('upload')}</button><button className="button primary" disabled={purchaseStatus(db,p)==='delivered'} onClick={()=>act({kind:'newDelivery',purchase:p.id,project:p.project})}><Truck size={16}/>{t('newDelivery')}</button></>}/>
    <div className="finance-metrics">{stats.map(s=><div className="finance-metric" key={s.key}><span>{t(s.key)}</span><strong>{money(s.value)}</strong></div>)}</div>
    <div className="section-stack">
      <Panel title={t('lineItems')} description={t('expected')+' · '+date(p.expected)}><Table head={[t('material'),t('orderedQty'),t('unitPrice'),t('receivedQty'),t('remainingQty')]} rows={p.lines.map(l=>{
        const m=db.materials.find(x=>x.id===l.material)
        return {key:l.id,cells:[name(m?.name??'—'),num(l.qty)+' '+t(m?.unit??''),money(l.price),num(received(db,p.id,l.id)),num(remaining(db,p,l))],open:()=>go({page:'materials',id:l.material})}
      })}/></Panel>
      <Panel title={t('deliveryHistory')}><Table head={[t('date'),t('material'),t('receivedQty')]} rows={deliveries.flatMap(d=>d.lines.map(l=>({key:d.id+l.line,cells:[date(d.date),name(db.materials.find(m=>m.id===p.lines.find(x=>x.id===l.line)?.material)?.name??'—'),num(l.qty)]})))}/></Panel>
      <Ledger project={p.project} purchase={p.id} supplier={p.supplier}/>
      <DocList links={[{entity:'purchase',id:p.id},...invoices.map(i=>({entity:'invoice' as const,id:i.id})),...payments.map(x=>({entity:'payment' as const,id:x.id}))]}/>
      <Timeline links={[p.id]}/>
    </div>
  </>
}
function Timeline({links}:{links:string[]}) {
  const {db,t,name,date}=useApp()
  return <Panel title={t('activity')}><Table head={[t('date'),t('activity'),t('details')]} rows={db.activity.filter(a=>a.links.some(l=>links.includes(l.id))).map(a=>({key:a.id,cells:[date(a.date),t(a.type),name(a.name)]}))}/></Panel>
}

export function Materials(){
  const {db,t,name,go,act,route,money}=useApp()
  const [query,setQuery]=useState('')
  const [category,setCategory]=useState('all')
  const selected=db.materials.find(x=>x.id===route.id)
  if(selected) return <MaterialDetail key={selected.id} material={selected.id}/>
  const filtered=db.materials.filter(m=>(category==='all'||m.category===category)&&matchText(query,m.name,m.spec))
  return <><Heading title={t('materials')} description={t('materialsCopy')} actions={<button className="button primary" onClick={()=>act({kind:'newMaterial'})}><Plus size={17}/>{t('newMaterial')}</button>}/>
  <div className="list-tools"><SearchBox query={query} setQuery={setQuery}/><select aria-label={t('category')} value={category} onChange={e=>setCategory(e.target.value)}>{['all',...categories].map(c=><option key={c} value={c}>{t(c)}</option>)}</select></div>
  <Panel><Table head={[t('material'),t('category'),t('unit'),t('latestPrice'),t('usedSuppliers')]} rows={filtered.map(m=>{
    const h=history(db,m.id)
    return {key:m.id,cells:[<span key="material" className="cell-icon"><span className="tile-icon tone-sage"><Package size={15}/></span><span>{name(m.name)}<small>{name(m.spec)}</small></span></span>,t(m.category),t(m.unit),h?money(h.latest):'—',h?h.suppliers.map(s=>name(db.suppliers.find(x=>x.id===s.supplier)?.name??'—')).join(', '):'—'],open:()=>go({page:'materials',id:m.id})}
  })} empty={t('noResults')}/></Panel></>
}
function MaterialDetail({material}:{material:string}) {
  const {db,t,name,money,date,num,go,act}=useApp()
  const m=db.materials.find(x=>x.id===material)!
  const h=history(db,m.id)
  const reqs=db.requirements.filter(x=>x.material===m.id)
  const [needed,setNeeded]=useState(reqs.find(x=>x.needed)?.needed??'')
  const recommended=h?.recommended
  return <>
  <Heading title={name(m.name)} description={[t(m.category),t(m.unit),name(m.spec)].filter(Boolean).join(' · ')} back={{page:'materials'}} actions={<><button className="button outline" onClick={()=>act({kind:'requirement',material:m.id})}><Plus size={17}/>{t('requirement')}</button><button className="button primary" onClick={()=>act({kind:'newPurchase',material:m.id})}><ShoppingCart size={16}/>{t('newPurchase')}</button></>}/>
  <div className="section-stack"><Panel title={t('recommendations')} description={h?[`${h.records.length} ${t('samples')}`,date(h.records.at(-1)!.p.date)+' – '+date(h.records[0].p.date),t('historicalNote')].join(' · '):t('insufficient')} action={<span className="tile-icon tone-sage"><Sparkles size={18}/></span>}>
    {h&&<><div className="inside-metrics">{[{k:'latestPrice',v:money(h.latest)},{k:'averagePrice',v:money(h.average)},{k:'range',v:money(h.min)+' – '+money(h.max)},{k:'change',v:h.change===null?'—':(h.change>0?'+':'')+h.change.toFixed(1)+'%'}].map(x=><div key={x.k}><span>{t(x.k)}</span><strong>{x.v}</strong></div>)}</div>
    <Table head={[t('supplier'),t('typical'),t('onTime'),t('samples')]} rows={h.suppliers.map(s=>({key:s.supplier,open:()=>go({page:'suppliers',id:s.supplier}),cells:[name(db.suppliers.find(x=>x.id===s.supplier)?.name??'—'),s.lead===null?'—':s.lead+' '+t('days'),s.onTime===null?'—':s.onTime+'% ('+s.dated+')',s.count]}))}/>
    {recommended&&<div className="recommendation"><div><strong>{t('recommendedSupplier')} · {name(db.suppliers.find(s=>s.id===recommended.supplier)?.name??'—')}</strong><p>{t('recommendationBasis')}</p></div><label>{t('needed')}<input type="date" value={needed} onChange={e=>setNeeded(e.target.value)}/></label><div><span>{t('orderBy')}</span><strong>{needed&&recommended.lead!==null?date(shift(needed,-recommended.lead)):'—'}</strong></div></div>}</>}
  </Panel>
  <Panel title={t('requirements')}><Table head={[t('project'),t('requiredQty'),t('orderedQty'),t('receivedQty'),t('needed')]} rows={reqs.map(r=>{
    const lines=(h?.records??[]).filter(x=>x.p.project===r.project)
    return {key:r.id,open:()=>go({page:'projects',id:r.project,tab:'materials'}),cells:[name(db.projects.find(p=>p.id===r.project)?.name??'—'),num(r.qty),num(lines.reduce((s,x)=>s+x.l.qty,0)),num(lines.reduce((s,x)=>s+received(db,x.p.id,x.l.id),0)),date(r.needed)]}
  })}/></Panel>
  <Panel title={t('history')}><Table head={[t('purchase'),t('date'),t('project'),t('supplier'),t('quantity'),t('unitPrice')]} rows={(h?.records??[]).map(({p,l})=>({key:l.id,open:()=>go({page:'projects',id:p.project,tab:'purchases',record:p.id}),cells:[purchaseNumber(p.id),date(p.date),name(db.projects.find(x=>x.id===p.project)?.name??'—'),name(db.suppliers.find(x=>x.id===p.supplier)?.name??'—'),num(l.qty),money(l.price)]}))}/></Panel>
  <DocList links={[{entity:'material',id:m.id}]}/><Timeline links={[m.id]}/></div></>
}
export function Suppliers(){
  const {db,t,name,go,act,route,money,date}=useApp()
  const [query,setQuery]=useState('')
  const supplier=db.suppliers.find(s=>s.id===route.id)
  const openBalance=(key:string)=>db.invoices.filter(i=>i.supplier===key).reduce((s,i)=>s+balance(db,i),0)
  if(supplier){
    const purchases=db.purchases.filter(p=>p.supplier===supplier.id)
    const fulfilled=purchases.filter(p=>purchaseStatus(db,p)==='delivered').flatMap(p=>{
      const last=db.deliveries.filter(x=>x.purchase===p.id).sort((a,b)=>a.date.localeCompare(b.date)).at(-1)
      return last?[{p,last}]:[]
    })
    const dated=fulfilled.filter(x=>x.p.expected)
    const materialIds=[...new Set(purchases.flatMap(p=>p.lines.map(l=>l.material)))]
    return <><Heading title={name(supplier.name)} description={name(supplier.location)} back={{page:'suppliers'}} actions={<button className="button primary" onClick={()=>act({kind:'newPurchase',supplier:supplier.id})}><Plus size={16}/>{t('newPurchase')}</button>}/>
    <div className="finance-metrics"><div className="finance-metric"><span>{t('outstanding')}</span><strong>{money(openBalance(supplier.id))}</strong></div><div className="finance-metric"><span>{t('typical')} · {fulfilled.length} {t('samples')}</span><strong>{fulfilled.length?Math.ceil(fulfilled.reduce((s,x)=>s+days(x.last.date,x.p.date),0)/fulfilled.length)+' '+t('days'):'—'}</strong></div><div className="finance-metric"><span>{t('onTime')} · {dated.length} {t('samples')}</span><strong>{dated.length?Math.round(100*dated.filter(x=>x.last.date<=x.p.expected).length/dated.length)+'%':'—'}</strong></div></div>
    <div className="section-stack">
      <Panel title={t('contact')}><div className="contact-details"><span>{supplier.contact||'—'}</span>{supplier.phone&&<a href={'tel:'+supplier.phone}>{supplier.phone}</a>}{supplier.email&&<a href={'mailto:'+supplier.email}>{supplier.email}</a>}</div></Panel>
      <Panel title={t('materials')}><Table head={[t('material'),t('latestPrice'),t('date')]} rows={materialIds.map(key=>{
        const m=db.materials.find(x=>x.id===key)
        const entry=history(db,key)?.records.find(r=>r.p.supplier===supplier.id)
        return {key,cells:[name(m?.name??'—'),entry?money(entry.l.price):'—',entry?date(entry.p.date):'—'],open:()=>go({page:'materials',id:key})}
      })}/></Panel>
      <Panel title={t('history')}><PurchaseTable purchases={purchases}/></Panel><Ledger supplier={supplier.id}/><DocList links={[{entity:'supplier',id:supplier.id}]}/></div></>
  }
  return <><Heading title={t('suppliers')} description={t('suppliersCopy')} actions={<button className="button primary" onClick={()=>act({kind:'newSupplier'})}><Plus size={17}/>{t('newSupplier')}</button>}/>
    <div className="list-tools"><SearchBox query={query} setQuery={setQuery}/></div><Panel><Table head={[t('supplier'),t('location'),t('contact'),t('purchases'),t('outstanding')]} rows={db.suppliers.filter(s=>matchText(query,s)).map(s=>({key:s.id,cells:[<span className="cell-icon" key="supplier"><span className="tile-icon tone-slate"><Building2 size={16}/></span>{name(s.name)}</span>,name(s.location),s.contact||s.phone||'—',db.purchases.filter(p=>p.supplier===s.id).length,money(openBalance(s.id))],open:()=>go({page:'suppliers',id:s.id})}))} empty={t('noResults')}/></Panel></>
}
