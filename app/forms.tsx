'use client'
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { FileText, Plus, Sparkles, Trash2, X } from 'lucide-react'
import { matchText, useApp, type Action, type Route } from './ui'
import { categories, documentTypes, sampleFiles, units } from '../lib/seed'
import { amount, balance, day, history, id, invoiceTotal, moneyInput, names, purchaseNumber, purchaseStatus, purchaseTotal, qtyInput, remaining, uniqueLinks, validatePurchase, type Document, type Entity, type Link, type Model, type Purchase } from '../lib/model'

type Choice = {key:string;label:string}
type Row = {key:string;material:string;purchase:string;invoice:string;qty:string;price:string;sum:string}
const blank = (material='',purchase='',invoice=''):Row=>({key:id(),material,purchase,invoice,qty:'',price:'',sum:''})
const decimal = (v:string|number)=>Number(String(v).replace(',','.'))
const stateError=(code='invalid')=>{throw new Error(code)}
const sumValid=(value:number)=>moneyInput.safeParse(value).success
const qtyValid=(value:number)=>qtyInput.safeParse(value).success
const validDate=(date:string)=>/^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(Date.parse(date))

function Field({label,children,wide}:{label:string;children:ReactNode;wide?:boolean}) {
  return <label className={'field'+(wide?' wide':'')}><span>{label}</span>{children}</label>
}
function Select({label,value,options,onChange,required=false,wide=false,placeholder}:{label:string;value:string;options:Choice[];onChange:(s:string)=>void;required?:boolean;wide?:boolean;placeholder?:string}) {
  const {t}=useApp()
  return <Field label={label} wide={wide}><select aria-label={label} required={required} value={value} onChange={e=>onChange(e.target.value)}><option value="">{placeholder??t('select')}</option>{options.map(c=><option value={c.key} key={c.key}>{c.label}</option>)}</select></Field>
}
function Input({label,value,onChange,required=false,type='text',step,min,max,wide=false}:{label:string;value:string;onChange:(s:string)=>void;required?:boolean;type?:string;step?:string;min?:string;max?:string;wide?:boolean}) {
  return <Field label={label} wide={wide}><input aria-label={label} value={value} required={required} type={type} step={step} min={min} max={max} onChange={e=>onChange(e.target.value)} maxLength={type==='text'?160:undefined}/></Field>
}

export function ActionDrawer({action:a,dismiss}:{action:Action;dismiss:()=>void}) {
  const {db,t,name,money,num,lang,save,go,act}=useApp()
  const header=useId()
  const dialog=useRef<HTMLDivElement>(null)
  const {kind}=a
  const doc=db.documents.find(x=>x.id===a.document)
  const [sample,setSample]=useState(a.sample==='choose'?'':a.sample??'')
  const [mode,setMode]=useState(a.sample?'sample':'manual')
  const [file,setFile]=useState<File|null>(null)
  const [fileType,setFileType]=useState<Document['type']>(doc?.type??(a.invoice?'invoice':'other'))
  const [links,setLinks]=useState<Link[]>(uniqueLinks([...(doc?.links??[]),...([
    ['project',a.project],['supplier',a.supplier],['material',a.material],['purchase',a.purchase],['invoice',a.invoice]
  ] as const).flatMap(([entity,key])=>key?[{entity,id:key}]:[])]))
  const [linkEntity,setLinkEntity]=useState<Entity>('project')
  const [linkId,setLinkId]=useState('')
  const [createProject,setCreateProject]=useState(Boolean(a.newProject))
  const [project,setProject]=useState(a.project??(kind==='upload'&&a.sample==='invoice'?'p1':''))
  const [supplier,setSupplier]=useState(a.supplier??(kind==='upload'&&a.sample==='invoice'?'s1':''))
  const [purchase,setPurchase]=useState(a.purchase??(kind==='upload'&&a.sample==='invoice'?'1018':''))
  const [material,setMaterial]=useState(a.material??'')
  const [label,setLabel]=useState('')
  const [location,setLocation]=useState('')
  const [budget,setBudget]=useState('')
  const [status,setStatus]=useState<ProjectStatus>('active')
  const [category,setCategory]=useState<string>(categories[0])
  const [unit,setUnit]=useState<string>(units[0])
  const [spec,setSpec]=useState('')
  const [contact,setContact]=useState('')
  const [phone,setPhone]=useState('')
  const [email,setEmail]=useState('')
  const [date,setDate]=useState(day)
  const [expected,setExpected]=useState('')
  const [tax,setTax]=useState('20')
  const [discount,setDiscount]=useState('0')
  const [qty,setQty]=useState('')
  const [reference,setReference]=useState(a.sample==='invoice'?'INV-208':'')
  const [sampleMaterial,setSampleMaterial]=useState(a.sample==='invoice'?'m1':'')
  const [sampleQty,setSampleQty]=useState('4200')
  const [samplePrice,setSamplePrice]=useState('3290')
  const [sampleAmount,setSampleAmount]=useState('16581600')
  const [rows,setRows]=useState<Row[]>(()=>a.sample==='estimate'?[{...blank('m1'),qty:'500'},{...blank('m2'),qty:'28'},{...blank('m3'),qty:'180'}]:[{...blank(a.material,a.purchase,a.invoice),price:a.material&&history(db,a.material)?String(history(db,a.material)!.latest):''}])
  const [deliveries,setDeliveries]=useState<Record<string,string>>({})
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const [appendFile,setAppendFile]=useState<File|null>(null)

  useEffect(()=>{
    const old=document.activeElement as HTMLElement|null
    const overflow=document.body.style.overflow
    document.body.style.overflow='hidden'
    dialog.current?.focus()
    return ()=>{document.body.style.overflow=overflow;old?.focus()}
  },[])
  useEffect(()=>{
    function key(event:KeyboardEvent) {
      if(event.key==='Escape'&&!busy)dismiss()
      if(event.key==='Tab'){
        const nodes=[...dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href]')??[]].filter(n=>n.getClientRects().length)
        const first=nodes[0];const last=nodes.at(-1)
        if(event.shiftKey&&(document.activeElement===first||document.activeElement===dialog.current)){event.preventDefault();last?.focus()}
        else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}
      }
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  },[busy,dismiss])

  const options=(entries:{id:string;name:Parameters<typeof name>[0]}[])=>entries.map(x=>({key:x.id,label:name(x.name)}))
  const purchaseOpts=(list:Purchase[])=>list.map(p=>({key:p.id,label:purchaseNumber(p.id)+' · '+name(db.projects.find(x=>x.id===p.project)?.name??'—')+' · '+name(db.suppliers.find(x=>x.id===p.supplier)?.name??'—')}))
  const materialOptions=options(db.materials)
  const projectOptions=options(db.projects)
  const supplierOptions=options(db.suppliers)
  const activeSample=mode==='sample'?sampleFiles.find(f=>f.key===sample):undefined
  const contextualProject=a.project||db.purchases.find(p=>p.id===a.purchase)?.project
  const openPurchases=db.purchases.filter(p=>(!contextualProject||p.project===contextualProject)&&purchaseStatus(db,p)!=='delivered')
  const deliveryPurchase=openPurchases.find(p=>p.id===purchase)
  const invoiceChoices=db.invoices.filter(i=>(!supplier||i.supplier===supplier)&&(!a.purchase||i.lines.some(l=>l.purchase===a.purchase))&&(!a.project||i.lines.some(l=>l.project===a.project))&&balance(db,i)>0)
  const invoicePurchases=db.purchases.filter(p=>p.supplier===supplier)
  const linkOptions:Record<Entity,Choice[]> = {
    project:projectOptions,supplier:supplierOptions,material:materialOptions,purchase:purchaseOpts(db.purchases),
    invoice:db.invoices.map(x=>({key:x.id,label:x.number})),payment:db.payments.map(x=>({key:x.id,label:x.reference||x.id.slice(0,8)}))
  }
  const suggestion=kind==='newMaterial'&&label.trim().length>=2?db.materials.filter(m=>matchText(label,m.name)).slice(0,4):[]
  const addLine=(row?:Row)=>setRows(x=>[...x,row??blank()])
  const editLine=(key:string,patch:Partial<Row>)=>setRows(x=>x.map(r=>r.key===key?{...r,...patch}:r))
  const removeLine=(key:string)=>setRows(x=>x.filter(r=>r.key!==key))
  const updateLinks=(entity:Entity,key:string)=>{if(key)setLinks(x=>uniqueLinks([...x,{entity,id:key}]))}
  const rowMoney=(r:Row)=>amount(decimal(r.qty),decimal(r.price))
  const simulatedTax=2000
  const estimateRows=activeSample?.key==='estimate'
  const invoiceSample=activeSample?.key==='invoice'
  const existingSampleInvoice=db.invoices.find(i=>i.supplier===supplier&&i.number.toLocaleLowerCase()===reference.trim().toLocaleLowerCase())
  const samplePurchases=db.purchases.filter(p=>p.project===project&&p.supplier===supplier)
  const formTitle=kind==='upload'&&activeSample?'simulation':kind
  const selectedUploadName=file?.name||doc?.name||activeSample?.name||''
  const purchaseDraft:Purchase={id:'',project,supplier,date,expected,tax:Math.round(decimal(tax)*100),discount:Math.round(decimal(discount)*100),lines:rows.map(r=>({id:r.key,material:r.material,qty:decimal(r.qty),price:decimal(r.price)}))}
  const totals=purchaseTotal(purchaseDraft)
  function chooseSample(key:string){
    const f=sampleFiles.find(x=>x.key===key)
    setSample(key);setMode('sample');setError('')
    if(!f)return
    setFileType(f.type)
    if(key==='estimate'){
      setProject(a.project??'p1');setRows([{...blank('m1'),qty:'500'},{...blank('m2'),qty:'28'},{...blank('m3'),qty:'180'}])
    }
    if(key==='invoice'){
      setProject(a.project??'p1');setSupplier(a.supplier??'s1');setPurchase(a.purchase??'1018');setReference('INV-208');setSampleMaterial('m1');setSampleQty('4200');setSamplePrice('3290');setSampleAmount('16581600')
    }
    if(key==='quotation')setLinks(x=>uniqueLinks([...x,{entity:'project',id:a.project??'p3'},{entity:'supplier',id:'s4'},{entity:'material',id:'m4'}]))
    if(key==='specification')setLinks(x=>uniqueLinks([...x,{entity:'project',id:a.project??'p2'},{entity:'material',id:'m2'}]))
    if(key==='certificate')setLinks(x=>uniqueLinks([...x,{entity:'project',id:a.project??'p1'},{entity:'material',id:'m3'},{entity:'supplier',id:'s3'}]))
  }
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault()
    if(busy)return
    setError('');setBusy(true)
    const key=id()
    const fileKey=id()
    let target:Route|undefined
    let original:{id:string;blob:Blob}|undefined
    const audit=(current:Model,type:string,title:Parameters<typeof name>[0],recordLinks:Link[])=>[{id:id(),type,name:title,date:day(),links:recordLinks},...current.activity]
    try {
      if(!validDate(date))stateError()
      if(kind==='newProject')target={page:'projects',id:key}
      if(kind==='newMaterial'&&!project)target={page:'materials',id:key}
      if(kind==='newSupplier')target={page:'suppliers',id:key}
      if(kind==='requirement'||kind==='newMaterial'&&project)target={page:'projects',id:project,tab:'materials'}
      if(kind==='newPurchase')target={page:'projects',id:project,tab:'purchases',record:key}
      if(kind==='newDelivery'&&deliveryPurchase)target={page:'projects',id:deliveryPurchase.project,tab:'purchases',record:deliveryPurchase.id}
      if(kind==='newInvoice'&&a.purchase&&contextualProject)target={page:'projects',id:contextualProject,tab:'purchases',record:a.purchase}
      if(kind==='newPayment'&&a.purchase&&contextualProject)target={page:'projects',id:contextualProject,tab:'purchases',record:a.purchase}
      if(kind==='upload'||kind==='editLinks'){
        if(kind==='upload'&&!activeSample&&!file)stateError()
        if(file&&mode==='manual')original={id:fileKey,blob:file}
        target=createProject?{page:'projects',id:key,tab:estimateRows?'materials':'documents'}:{page:'documents',id:doc?.id??fileKey}
      }
      if(appendFile)original={id:fileKey,blob:appendFile}
      await save(current=>{
        const next:Model={...current}
        const recordActivity=(type:string,title:Parameters<typeof name>[0],recordLinks:Link[])=>{next.activity=audit(current,type,title,recordLinks)}
        const newProject=()=>{
          if(!label.trim()||!sumValid(decimal(budget)))stateError()
          next.projects=[{id:key,name:label.trim(),location:location.trim(),budget:decimal(budget),status,created:day()},...current.projects]
          return key
        }
        const requirementRows=(p:string,reqs:{material:string;qty:number;needed:string}[])=>{
          const updated=[...current.requirements]
          for(const r of reqs){
            if(!r.material||!qtyValid(r.qty)||r.needed&&!validDate(r.needed))stateError()
            const index=updated.findIndex(x=>x.project===p&&x.material===r.material)
            if(index>=0){
              const found=updated[index]
              const combined=Math.round((found.qty+r.qty)*1000)/1000
              if(!qtyValid(combined))stateError()
              updated[index]={...found,qty:combined,needed:r.needed||found.needed}
            } else updated.push({id:id(),project:p,...r})
          }
          next.requirements=updated
        }
        const appendInvoice=(record:Model['invoices'][number], permitExisting=false)=>{
          const duplicated=current.invoices.find(i=>i.supplier===record.supplier&&i.number.toLocaleLowerCase()===record.number.toLocaleLowerCase())
          if(duplicated){if(permitExisting)return duplicated;stateError('duplicate')}
          if(!record.supplier||!record.number||!record.lines.length||record.lines.some(l=>!l.project||!sumValid(l.amount)||l.amount===0)||!sumValid(invoiceTotal(record)))stateError()
          next.invoices=[record,...current.invoices]
          return record
        }
        if(kind==='newProject'){newProject();recordActivity('newProject',label,[{entity:'project',id:key}])}
        if(kind==='newMaterial'){
          if(!label.trim()||!category||!unit)stateError()
          next.materials=[{id:key,name:label.trim(),category,unit,spec:spec.trim()},...current.materials]
          if(project)requirementRows(project,[{material:key,qty:decimal(qty),needed:expected}])
          recordActivity('newMaterial',label,[{entity:'material',id:key},...(project?[{entity:'project' as const,id:project}]:[])])
        }
        if(kind==='requirement'){
          if(!project||!current.materials.some(m=>m.id===material))stateError()
          requirementRows(project,[{material,qty:decimal(qty),needed:expected}])
          recordActivity('requirement',current.materials.find(x=>x.id===material)?.name??'', [{entity:'project',id:project},{entity:'material',id:material}])
        }
        if(kind==='newSupplier'){
          if(!label.trim())stateError()
          next.suppliers=[{id:key,name:label.trim(),location:location.trim(),contact:contact.trim(),phone:phone.trim(),email:email.trim()},...current.suppliers]
          recordActivity('newSupplier',label,[{entity:'supplier',id:key}])
        }
        if(kind==='newPurchase'){
          if(!project||!supplier||!validatePurchase(purchaseDraft)||rows.some(r=>r.price.trim()===''))stateError()
          next.purchases=[{...purchaseDraft,id:key},...current.purchases]
          recordActivity('orderedEvent',purchaseNumber(key),[{entity:'project',id:project},{entity:'purchase',id:key},...rows.map(r=>({entity:'material' as const,id:r.material}))])
        }
        if(kind==='newDelivery'){
          const candidate=current.purchases.find(x=>x.id===purchase)
          if(!candidate||date<candidate.date||date>day())throw new Error('invalid')
          const delivered=candidate.lines.flatMap(l=>deliveries[l.id]&&decimal(deliveries[l.id])!==0?[{line:l.id,qty:decimal(deliveries[l.id])}]:[])
          if(!delivered.length||delivered.some(l=>!qtyValid(l.qty)||l.qty>remaining(current,candidate,candidate.lines.find(x=>x.id===l.line)!)))stateError()
          next.deliveries=[{id:key,purchase:candidate.id,date,lines:delivered},...current.deliveries]
          recordActivity('deliveredEvent',purchaseNumber(candidate.id),[{entity:'project',id:candidate.project},{entity:'purchase',id:candidate.id},...candidate.lines.filter(l=>delivered.some(d=>d.line===l.id)).map(l=>({entity:'material' as const,id:l.material}))])
        }
        if(kind==='newInvoice'){
          const invoice=appendInvoice({id:key,supplier,number:reference.trim(),date,lines:rows.map(r=>{
            const p=current.purchases.find(x=>x.id===r.purchase&&x.supplier===supplier)
            if(r.purchase&&!p)stateError()
            return {id:r.key,purchase:p?.id??'',project:p?.project??project,material:r.material,amount:decimal(r.sum)}
          })})
          const matches=uniqueLinks([{entity:'invoice',id:invoice.id},{entity:'supplier',id:supplier},...invoice.lines.flatMap(l=>[{entity:'project' as const,id:l.project},...(l.purchase?[{entity:'purchase' as const,id:l.purchase}]:[]),...(l.material?[{entity:'material' as const,id:l.material}]:[])])])
          if(appendFile) next.documents=[{id:fileKey,name:appendFile.name,type:'invoice',mime:appendFile.type,date:day(),status:'linked',links:matches},...current.documents]
          recordActivity('newInvoice',invoice.number,matches)
        }
        if(kind==='newPayment'){
          const totalsByInvoice=new Map<string,number>()
          for(const row of rows){
            const item=current.invoices.find(i=>i.id===row.invoice&&i.supplier===supplier)
            const value=decimal(row.sum)
            if(!item||!sumValid(value)||value<=0||date<item.date)throw new Error('invalid')
            totalsByInvoice.set(item.id,(totalsByInvoice.get(item.id)??0)+value)
          }
          const allocations=[...totalsByInvoice].map(([invoice,value])=>({invoice,amount:value}))
          if(!allocations.length||allocations.some(x=>x.amount>balance(current,current.invoices.find(i=>i.id===x.invoice)!)))stateError()
          next.payments=[{id:key,supplier,reference:reference.trim(),date,allocations},...current.payments]
          const matched=current.invoices.filter(i=>totalsByInvoice.has(i.id))
          recordActivity('newPayment',reference.trim()||t('payment'),uniqueLinks([{entity:'payment',id:key},...matched.flatMap(i=>[{entity:'invoice' as const,id:i.id},...i.lines.flatMap(l=>[{entity:'project' as const,id:l.project},...(l.purchase?[{entity:'purchase' as const,id:l.purchase}]:[])])])]))
        }
        if(kind==='upload'||kind==='editLinks'){
          let approved=links
          const selectedProject=createProject?newProject():project
          if(selectedProject)approved=[...approved,{entity:'project',id:selectedProject}]
          let invoiceCurrencyAmount=decimal(sampleAmount)
          if(invoiceSample){
            let supplierKey=supplier
            if(supplier==='new'){
              if(!contact.trim())stateError()
              supplierKey=id()
              next.suppliers=[{id:supplierKey,name:contact.trim(),location:'',contact:'',phone:'',email:''},...current.suppliers]
            }
            let purchaseKey=purchase
            const prior=current.invoices.find(i=>i.supplier===supplierKey&&i.number.toLocaleLowerCase()===reference.trim().toLocaleLowerCase())
            if(prior) purchaseKey=prior.lines[0].purchase
            else if(purchase==='new'){
              const draft:Purchase={id:id(),project:selectedProject,supplier:supplierKey,date,expected:'',tax:simulatedTax,discount:0,lines:[{id:id(),material:sampleMaterial,qty:decimal(sampleQty),price:decimal(samplePrice)}]}
              if(!selectedProject||!supplierKey||!validatePurchase(draft))stateError()
              purchaseKey=draft.id;next.purchases=[draft,...current.purchases]
              if(!sampleAmount)invoiceCurrencyAmount=purchaseTotal(draft).total
            } else if(purchase){
              const p=current.purchases.find(x=>x.id===purchase)
              if(!p||p.project!==selectedProject||p.supplier!==supplierKey)stateError()
            }
            const invoice=appendInvoice({id:id(),supplier:supplierKey,number:reference.trim(),date,lines:[{id:id(),purchase:purchaseKey,project:selectedProject,material:sampleMaterial,amount:invoiceCurrencyAmount}]},true)
            approved=[...approved,{entity:'supplier',id:invoice.supplier},{entity:'project',id:invoice.lines[0].project},{entity:'material',id:invoice.lines[0].material},{entity:'invoice',id:invoice.id},...(invoice.lines[0].purchase?[{entity:'purchase' as const,id:invoice.lines[0].purchase}]:[])]
          }
          if(estimateRows){
            if(!selectedProject||!rows.length)stateError()
            requirementRows(selectedProject,rows.map(r=>({material:r.material,qty:decimal(r.qty),needed:expected})))
            approved=[...approved,...rows.map(r=>({entity:'material' as const,id:r.material}))]
          }
          const identity=doc?.id??fileKey
          const newDoc:Document={id:identity,name:selectedUploadName,type:activeSample?.type??fileType,mime:doc?.mime??(activeSample?'application/pdf':file?.type??''),date:doc?.date??day(),status:kind==='editLinks'||activeSample?'linked':'review',links:uniqueLinks(approved.filter(l=>l.id)),sample:doc?.sample??activeSample?.key}
          next.documents=doc?current.documents.map(d=>d.id===identity?newDoc:d):[newDoc,...current.documents]
          recordActivity(activeSample?'confirmed':'uploaded',newDoc.name,newDoc.links)
        }
        return next
      },original,target)
    } catch(e) {
      const code=e instanceof Error&&['invalid','duplicate'].includes(e.message)?e.message:'failed'
      setError(t(code))
    } finally {setBusy(false)}
  }

  const projectsField=<Select label={t('project')} options={projectOptions} value={project} onChange={v=>{setProject(v);if(invoiceSample)setPurchase('')}} required/>
  const materialField=<Select label={t('material')} options={materialOptions} value={material} onChange={setMaterial} required/>
  const projectFields=<><Input label={t('projectName')} value={label} onChange={setLabel} required wide/><Input label={t('location')} value={location} onChange={setLocation}/><Input label={t('budget')+' · AMD'} value={budget} onChange={setBudget} type="number" min="0" step="1"/><Select label={t('status')} options={['active','planned','completed'].map(k=>({key:k,label:t(k)}))} value={status} onChange={v=>setStatus((v||'active') as ProjectStatus)}/></>
  const dateField=<Input label={t('date')} value={date} onChange={setDate} type="date" required/>
  const linkEditor=<div className="wide form-section"><h3>{t('relations')}</h3><div className="form-grid"><Select label={t('name')} options={(Object.keys(linkOptions) as Entity[]).map(key=>({key,label:t(key)}))} value={linkEntity} onChange={v=>{setLinkEntity((v||'project') as Entity);setLinkId('')}}/><div className="inline-field"><Select label={t(linkEntity)} options={linkOptions[linkEntity]} value={linkId} onChange={setLinkId}/><button type="button" className="button outline" aria-label={t('add')} disabled={!linkId} onClick={()=>{updateLinks(linkEntity,linkId);setLinkId('')}}><Plus size={16}/></button></div></div>
  <div className="chips">{links.map(l=><button className="chip removable" type="button" key={l.entity+l.id} onClick={()=>setLinks(x=>x.filter(y=>y.id!==l.id||y.entity!==l.entity))}>{names(db,l,lang)}<X size={13}/></button>)}</div></div>
  const materialRows=(withPrice:boolean)=><div className="wide form-section"><h3>{t(withPrice?'lineItems':'requirements')}</h3>{rows.map((r,i)=><div className="entry-row" key={r.key}><div className="entry-title"><strong>{t('line')} {i+1}</strong>{rows.length>1&&<button type="button" className="icon-button" aria-label={t('removeLine')} onClick={()=>removeLine(r.key)}><Trash2 size={16}/></button>}</div><div className="form-grid"><Select label={t('material')} options={materialOptions} value={r.material} onChange={v=>editLine(r.key,{material:v,...(withPrice&&history(db,v)?{price:String(history(db,v)!.latest)}:{})})} required wide/><Input label={t('quantity')} value={r.qty} onChange={v=>editLine(r.key,{qty:v})} required type="number" min="0.001" step="0.001"/>{withPrice&&<Input label={t('unitPrice')+' · AMD'} value={r.price} onChange={v=>editLine(r.key,{price:v})} required type="number" min="0" step="1"/>}</div>{withPrice&&rowMoney(r)>0&&<span className="line-total">{money(rowMoney(r))}</span>}</div>)}<button className="button outline" type="button" disabled={rows.length>=100} onClick={()=>addLine()}><Plus size={16}/>{t('addLine')}</button></div>

  return <div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy)dismiss()}}><div ref={dialog} tabIndex={-1} className="drawer" role="dialog" aria-modal="true" aria-labelledby={header}>
  <div className="drawer-head"><div><h2 id={header}>{t(formTitle)}</h2>{kind==='newProject'&&<p>{t('draftHint')}</p>}</div><button type="button" className="icon-button" aria-label={t('close')} onClick={dismiss} disabled={busy}><X size={22}/></button></div>
  <form onSubmit={submit} className="drawer-form">
    <div className="drawer-body form-grid">
      {kind==='newProject'&&projectFields}
      {kind==='newMaterial'&&<><Input label={t('name')} value={label} onChange={setLabel} wide required/>{suggestion.length>0&&<div className="notice wide"><strong>{t('catalogMatch')}</strong><div className="chips">{suggestion.map(m=><button type="button" className="chip" key={m.id} onClick={()=>{if(project)act({kind:'requirement',project,material:m.id});else{dismiss();go({page:'materials',id:m.id})}}}>{name(m.name)}</button>)}</div></div>}<Select label={t('category')} options={categories.map(key=>({key,label:t(key)}))} value={category} onChange={setCategory} required/><Select label={t('unit')} options={units.map(key=>({key,label:t(key)}))} value={unit} onChange={setUnit} required/><Field label={t('spec')} wide><textarea rows={3} value={spec} onChange={e=>setSpec(e.target.value)}/></Field><Select label={t('project')} value={project} options={projectOptions} onChange={setProject} placeholder={t('optional')}/>{project&&<><Input label={t('quantity')} type="number" min="0.001" step="0.001" value={qty} onChange={setQty} required/><Input label={t('needed')} type="date" value={expected} onChange={setExpected}/></>}</>}
      {kind==='requirement'&&<>{projectsField}{materialField}<Input label={t('quantity')} type="number" min="0.001" step="0.001" value={qty} onChange={setQty} required/><Input label={t('needed')} type="date" value={expected} onChange={setExpected}/></>}
      {kind==='newSupplier'&&<><Input label={t('name')} value={label} onChange={setLabel} required wide/><Input label={t('location')} value={location} onChange={setLocation}/><Input label={t('contact')} value={contact} onChange={setContact}/><Input label={t('phone')} type="tel" value={phone} onChange={setPhone}/><Input label={t('email')} type="email" value={email} onChange={setEmail}/></>}
      {kind==='newPurchase'&&<>{projectsField}<Select label={t('supplier')} options={supplierOptions} value={supplier} onChange={setSupplier} required/><Input label={t('orderDate')} value={date} onChange={setDate} type="date" required/><Input label={t('expected')} value={expected} onChange={setExpected} type="date" min={date}/>{materialRows(true)}<Input label={t('tax')} value={tax} onChange={setTax} type="number" min="0" max="100" step="0.01"/><Input label={t('discount')} value={discount} onChange={setDiscount} type="number" min="0" max="100" step="0.01"/><div className="notice total-notice wide"><span>{t('total')}</span><strong>{money(totals.total)}</strong></div></>}
      {kind==='newDelivery'&&<>{openPurchases.length?<><Select label={t('selectPurchase')} options={purchaseOpts(openPurchases)} value={purchase} onChange={v=>{setPurchase(v);setDeliveries({})}} required wide/><Input label={t('deliveryDate')} value={date} onChange={setDate} type="date" min={deliveryPurchase?.date} max={day()} required/>{deliveryPurchase&&<div className="wide form-section"><h3>{t('receivedQty')}</h3>{deliveryPurchase.lines.filter(l=>remaining(db,deliveryPurchase,l)>0).map(l=>{
        const m=db.materials.find(x=>x.id===l.material);const rem=remaining(db,deliveryPurchase,l)
        return <div className="delivery-entry" key={l.id}><div><strong>{name(m?.name??'—')}</strong><small>{t('remainingQty')} · {num(rem)} {t(m?.unit??'')}</small></div><Input label={t('quantity')} type="number" min="0" max={String(rem)} step="0.001" value={deliveries[l.id]??''} onChange={v=>setDeliveries(x=>({...x,[l.id]:v}))}/></div>
      })}</div>}</>:<div className="notice wide">{t('noOpenPurchases')}</div>}</>}
      {kind==='newInvoice'&&<><Select label={t('supplier')} options={supplierOptions} value={supplier} onChange={v=>{setSupplier(v);setRows([blank()])}} required/>{project||!a.purchase?<Select label={t('project')} options={projectOptions} value={project} onChange={setProject} placeholder={t('optional')}/>:null}<Input label={t('invoiceNumber')} value={reference} onChange={setReference} required/>{dateField}
      <div className="wide form-section"><h3>{t('lineItems')}</h3>{rows.map((r,i)=><div className="entry-row" key={r.key}><div className="entry-title"><strong>{t('line')} {i+1}</strong>{rows.length>1&&<button type="button" className="icon-button" aria-label={t('removeLine')} onClick={()=>removeLine(r.key)}><Trash2 size={16}/></button>}</div><div className="form-grid"><Select label={t('purchase')} options={purchaseOpts(invoicePurchases)} value={r.purchase} onChange={v=>editLine(r.key,{purchase:v})} placeholder={t('standalone')} wide/><Select label={t('material')} options={materialOptions} value={r.material} onChange={v=>editLine(r.key,{material:v})} placeholder={t('optional')}/><Input label={t('sum')+' · AMD'} value={r.sum} onChange={v=>editLine(r.key,{sum:v})} required type="number" min="1" step="1"/></div></div>)}<button type="button" className="button outline" onClick={()=>addLine()}><Plus size={16}/>{t('addLine')}</button></div>
      <Field label={t('upload')+' · '+t('optional')} wide><input type="file" onChange={e=>{const f=e.target.files?.[0];if(f&&f.size>25*1024*1024){setError(t('fileLimit'));e.currentTarget.value='';setAppendFile(null)}else{setAppendFile(f??null);setError('')}}}/></Field></>}
      {kind==='newPayment'&&<><Select label={t('supplier')} options={supplierOptions} value={supplier} onChange={v=>{setSupplier(v);setRows([blank()])}} required/><Input label={t('reference')} value={reference} onChange={setReference}/>{dateField}<div className="wide form-section"><h3>{t('allocations')}</h3>{supplier&&!invoiceChoices.length&&<div className="notice">{t('noOpenInvoices')}</div>}{rows.map((r,i)=><div className="entry-row" key={r.key}><div className="entry-title"><strong>{t('line')} {i+1}</strong>{rows.length>1&&<button type="button" className="icon-button" aria-label={t('removeLine')} onClick={()=>removeLine(r.key)}><Trash2 size={16}/></button>}</div><div className="form-grid"><Select label={t('selectInvoice')} options={invoiceChoices.map(x=>({key:x.id,label:x.number+' · '+money(balance(db,x))}))} value={r.invoice} onChange={v=>editLine(r.key,{invoice:v,sum:''})} required/><Input label={t('sum')+' · AMD'} value={r.sum} onChange={v=>editLine(r.key,{sum:v})} required type="number" min="1" step="1" max={r.invoice&&invoiceChoices.find(x=>x.id===r.invoice)?String(balance(db,invoiceChoices.find(x=>x.id===r.invoice)!)):undefined}/></div></div>)}<button type="button" className="button outline" onClick={()=>addLine()}><Plus size={16}/>{t('addLine')}</button></div></>}
      {kind==='upload'&&<>
        {!doc&&<div className="segmented wide"><button type="button" className={mode==='manual'?'chosen':''} onClick={()=>{setMode('manual');setFileType('other');setError('')}}><FileText size={16}/>{t('manualUpload')}</button><button type="button" className={mode==='sample'?'chosen':''} onClick={()=>{setMode('sample');setError('')}}><Sparkles size={16}/>{t('chooseSample')}</button></div>}
        {mode==='sample'&&!doc&&<Select label={t('chooseSample')} options={sampleFiles.map(f=>({key:f.key,label:t(f.type)+' · '+f.name.split(' · ')[0]}))} value={sample} onChange={chooseSample} required wide/>}
        {activeSample&&<div className="notice wide"><strong><Sparkles size={17}/>{t('simulation')}</strong><p>{t('simulationCopy')}</p><a href={activeSample.path} target="_blank" rel="noreferrer">{activeSample.name}</a></div>}
        {mode==='manual'&&<><Field label={t('uploadFile')} wide><input type="file" required onChange={e=>{const f=e.currentTarget.files?.[0];if(f&&f.size>25*1024*1024){setError(t('fileLimit'));e.currentTarget.value='';setFile(null)}else{setFile(f??null);setError('')}}}/></Field><Select label={t('fileType')} options={documentTypes.map(key=>({key,label:t(key)}))} value={fileType} onChange={v=>setFileType(v as Document['type'])} required wide/><div className="notice wide">{t('manualCopy')}</div></>}
        {(a.newProject||estimateRows||invoiceSample)&&<div className="segmented wide"><button type="button" className={createProject?'chosen':''} onClick={()=>{setCreateProject(true);setPurchase('')}}>{t('newProjectMode')}</button><button type="button" className={!createProject?'chosen':''} onClick={()=>setCreateProject(false)}>{t('existingProject')}</button></div>}
        {createProject?projectFields:(estimateRows||invoiceSample||a.newProject)&&projectsField}
        {estimateRows&&<>{materialRows(false)}<Input label={t('needed')} value={expected} onChange={setExpected} type="date"/></>}
        {invoiceSample&&<>
          <Select label={t('supplier')} options={[...supplierOptions,{key:'new',label:t('createSupplier')}]} value={supplier} onChange={v=>{setSupplier(v);setPurchase('')}} required/>
          {supplier==='new'&&<Input label={t('name')} value={contact} onChange={setContact} required/>}
          <Input label={t('invoiceNumber')} value={reference} onChange={setReference} required/>{dateField}
          <Select label={t('purchase')} value={purchase} options={[...(createProject?[]:purchaseOpts(samplePurchases)),{key:'new',label:t('createPurchase')}]} onChange={setPurchase} placeholder={t('standalone')} wide/>
          <Select label={t('material')} options={materialOptions} value={sampleMaterial} onChange={setSampleMaterial} required/>
          {purchase==='new'&&<><Input label={t('quantity')} value={sampleQty} onChange={setSampleQty} type="number" min="0.001" step="0.001" required/><Input label={t('unitPrice')+' · AMD'} value={samplePrice} onChange={setSamplePrice} type="number" min="0" step="1" required/></>}
          <Input label={t('sum')+' · AMD'} value={sampleAmount} onChange={setSampleAmount} type="number" min="1" step="1" required/>
          {existingSampleInvoice&&<div className="notice wide">{t('noDuplicateInvoice')}</div>}
        </>}
        {(mode==='manual'||activeSample)&&linkEditor}
      </>}
      {kind==='editLinks'&&<><Select label={t('fileType')} options={documentTypes.map(key=>({key,label:t(key)}))} value={fileType} onChange={v=>setFileType(v as Document['type'])} required wide/>{linkEditor}</>}
      {error&&<div className="notice danger wide" role="alert">{error}</div>}
    </div>
    <div className="drawer-footer"><button type="button" className="button outline" onClick={dismiss} disabled={busy}>{t('cancel')}</button><button type="submit" className="button primary" disabled={busy||(kind==='newDelivery'&&!openPurchases.length)||(kind==='upload'&&mode==='sample'&&!activeSample)}>{t(busy?'saving':activeSample?'confirmedCopy':'save')}</button></div>
  </form></div></div>
}
type ProjectStatus='active'|'planned'|'completed'
