'use client'
import { useEffect, useState } from 'react'
import { Download, FileText, Link2, Plus, Sparkles, Upload } from 'lucide-react'
import { Badge, Empty, Heading, Matches, Panel, SearchBox, Table, matchText, useApp } from './ui'
import { repository } from '../lib/repository'
import { documentTypes, sampleFiles } from '../lib/seed'
import { names, type Document } from '../lib/model'

export function Documents({project}:{project?:string}) {
  const {route,db,t,go,act,date,name,lang}=useApp()
  const [query,setQuery]=useState('')
  const [type,setType]=useState('')
  const [p,setP]=useState('')
  const [supplier,setSupplier]=useState('')
  const [status,setStatus]=useState('')
  const selected=route.page==='documents'?db.documents.find(d=>d.id===route.id):undefined
  if(selected) return <DocumentDetail key={selected.id} doc={selected}/>
  const projectId=project??p
  const filtered=db.documents.filter(d=>(!projectId||d.links.some(l=>l.entity==='project'&&l.id===projectId))&&(!supplier||d.links.some(l=>l.entity==='supplier'&&l.id===supplier))&&(!type||d.type===type)&&(!status||d.status===status)&&matchText(query,d.name,t(d.type),d.links.map(l=>names(db,l,lang))))
  return <>
    {!project&&<Heading title={t('documents')} description={t('documentsCopy')} actions={<><button className="button outline" onClick={()=>act({kind:'upload',sample:'choose'})}><Sparkles size={16}/>{t('smartUpload')}</button><button className="button primary" onClick={()=>act({kind:'upload'})}><Upload size={16}/>{t('upload')}</button></>}/>}
    <div className="list-tools"><SearchBox query={query} setQuery={setQuery}/><select aria-label={t('fileType')} value={type} onChange={e=>setType(e.target.value)}><option value="">{t('fileType')}</option>{documentTypes.map(k=><option key={k} value={k}>{t(k)}</option>)}</select>
    {!project&&<select aria-label={t('project')} value={p} onChange={e=>setP(e.target.value)}><option value="">{t('project')}</option>{db.projects.map(x=><option key={x.id} value={x.id}>{name(x.name)}</option>)}</select>}
    <select aria-label={t('supplier')} value={supplier} onChange={e=>setSupplier(e.target.value)}><option value="">{t('supplier')}</option>{db.suppliers.map(x=><option key={x.id} value={x.id}>{name(x.name)}</option>)}</select><select aria-label={t('status')} value={status} onChange={e=>setStatus(e.target.value)}><option value="">{t('status')}</option><option value="review">{t('review')}</option><option value="linked">{t('linked')}</option></select></div>
    <Panel><Table head={[t('document'),t('fileType'),t('project'),t('date'),t('status')]} rows={filtered.map(d=>({key:d.id,cells:[<span className="cell-icon" key="doc"><span className="tile-icon tone-amber"><FileText size={16}/></span>{d.name}</span>,t(d.type),d.links.filter(l=>l.entity==='project').map(l=>names(db,l,lang)).join(', ')||'—',date(d.date),<Badge key="status" status={d.status}/>],open:()=>go({page:'documents',id:d.id})}))} empty={t('noResults')}/></Panel>
  </>
}
function DocumentDetail({doc}:{doc:Document}) {
  const {t,date,act}=useApp()
  const [source,setSource]=useState('')
  const [error,setError]=useState(false)
  const sample=sampleFiles.find(f=>f.key===doc.sample)
  useEffect(()=>{
    if(sample)return
    let disposed=false
    let url=''
    repository.original(doc.id).then(blob=>{
      if(disposed)return
      if(!blob){setError(true);return}
      url=URL.createObjectURL(blob);setSource(url)
    }).catch(()=>{if(!disposed)setError(true)})
    return ()=>{disposed=true;if(url)URL.revokeObjectURL(url)}
  },[doc.id,sample])
  const preview=sample?.path??source
  return <>
  <Heading title={doc.name} description={t(doc.type)+' · '+date(doc.date)} back={{page:'documents'}} actions={<><Badge status={doc.status}/>{preview&&<a className="button outline" href={preview} download={doc.name}><Download size={17}/>{t('original')}</a>}{doc.status==='review'&&<button className="button primary" onClick={()=>act(sample?{kind:'upload',sample:sample.key,document:doc.id}:{kind:'editLinks',document:doc.id})}>{sample?<Sparkles size={17}/>:<Plus size={17}/>} {t(sample?'simulation':'markReviewed')}</button>}</>}/>
  <div className="document-detail"><Panel title={t('preview')}>
    {error?<Empty title={t('sourceMissing')}/>:!preview?<Empty title={t('loading')}/>:doc.mime==='application/pdf'?<iframe className="pdf-preview" title={doc.name} src={preview}/>:['image/png','image/jpeg','image/webp','image/gif','image/avif','image/bmp'].includes(doc.mime)?<div className="image-preview" role="img" aria-label={doc.name} style={{backgroundImage:`url("${preview}")`}}/>:<Empty title={t('noInline')}/>}
  </Panel>
  <Panel title={t('relations')} action={<button className="icon-button" aria-label={t('editLinks')} onClick={()=>act({kind:'editLinks',document:doc.id})}><Link2 size={18}/></button>}><div className="linked-list">{doc.links.length?<Matches links={doc.links}/>:<Empty/>}</div><div className="panel-footer"><button className="button outline" onClick={()=>act({kind:'editLinks',document:doc.id})}>{t('editLinks')}</button></div></Panel></div></>
}
