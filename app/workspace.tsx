'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Bell, Building2, Check, ChevronDown, ChevronRight, FileText, FolderKanban, Globe2, LayoutDashboard, Menu, Package, Plus, Search, Settings2, Truck, UsersRound, Wallet, X, Layers3, ReceiptText, ShoppingCart } from 'lucide-react'
import { Context, Empty, SearchBox, matchText, type Action, type Page, type Route, type Save } from './ui'
import { Overview, Alerts } from './dashboard'
import { Projects, Materials, Suppliers } from './records'
import { Documents } from './documents'
import { ActionDrawer } from './forms'
import { repository } from '../lib/repository'
import { seed } from '../lib/seed'
import { purchaseStatus, value, type Lang } from '../lib/model'
import { translate } from '../lib/i18n'

const nav = [{key:'overview',icon:LayoutDashboard},{key:'projects',icon:FolderKanban},{key:'materials',icon:Layers3},{key:'suppliers',icon:UsersRound},{key:'documents',icon:FileText}] as const
const pages=['overview','projects','materials','suppliers','documents','settings','alerts']
const getRoute=():Route=>{
  const [page,id,tab,record] = location.hash.slice(1).split('/')
  return {page:(pages.includes(page)?page:'overview') as Page,id,tab,record}
}
const actions = [
  {kind:'newProject',icon:Building2},{kind:'newMaterial',icon:Package},{kind:'newPurchase',icon:ShoppingCart},{kind:'newDelivery',icon:Truck},{kind:'upload',icon:FileText},{kind:'newInvoice',icon:ReceiptText},{kind:'newPayment',icon:Wallet}
]
export default function Home() {
  const [db,setDb]=useState(seed)
  const [ready,setReady]=useState(false)
  const [loadError,setLoadError]=useState(false)
  const [lang,setLangState]=useState<Lang>('hy')
  const [route,setRoute]=useState<Route>({page:'overview'})
  const [menu,setMenu]=useState('')
  const [mobile,setMobile]=useState(false)
  const [action,setAction]=useState<Action|null>(null)
  const [query,setQuery]=useState('')
  const [toast,setToast]=useState(false)
  const toastTimer=useRef<ReturnType<typeof setTimeout>|null>(null)
  const initialized=useRef(false)
  const t=(k:string)=>translate(lang,k)
  const go=useCallback((r:Route)=>{
    const hash=[r.page,r.id,r.tab,r.record].filter(Boolean).join('/')
    if(location.hash!=='#'+hash) history.pushState(null,'','#'+hash)
    setRoute(r);setMenu('');setMobile(false);window.scrollTo(0,0)
  },[])
  function setLang(l:Lang) {
    setLangState(l)
    document.documentElement.lang=l
    try {localStorage.setItem('kark-language',l)} catch {}
    setMenu('')
  }
  useEffect(()=>{
    const update=()=>{setRoute(getRoute());setMenu('');setMobile(false)}
    queueMicrotask(()=>{
      update()
      try { if(localStorage.getItem('kark-language')==='en') {setLangState('en');document.documentElement.lang='en'} } catch {}
    })
    repository.read().then(result=>{setDb(result);setReady(true);initialized.current=true}).catch(()=>{setLoadError(true);setReady(true)})
    const refresh=()=>{if(initialized.current) repository.read().then(setDb).catch(()=>{})}
    const keys=(event:KeyboardEvent)=>{
      if ((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k') {event.preventDefault();setMenu(v=>v==='search'?'':'search')}
      if (event.key==='Escape') {setMenu('');setMobile(false)}
    }
    window.addEventListener('hashchange',update)
    window.addEventListener('popstate',update)
    window.addEventListener('keydown',keys)
    window.addEventListener('focus',refresh)
    return ()=>{window.removeEventListener('hashchange',update);window.removeEventListener('popstate',update);window.removeEventListener('keydown',keys);window.removeEventListener('focus',refresh)}
  },[])
  const save:Save=async (change,original,target)=>{
    const result=await repository.update(change,original)
    setDb(result);setAction(null);setToast(true)
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current=setTimeout(()=>setToast(false),2900)
    if(target)go(target)
  }
  const act=(a:Action)=>{setMenu('');setAction(a)}
  const universal=(kind:string)=>{
    const purchase=route.page==='projects'?db.purchases.find(p=>p.id===route.record):undefined
    act({kind,project:route.page==='projects'?route.id:undefined,purchase:purchase?.id,material:route.page==='materials'?route.id:undefined,supplier:route.page==='suppliers'?route.id:purchase?.supplier})
  }
  const searchResults=[
    ...db.projects.map(x=>({key:x.id,name:value(x.name,lang),type:'project',route:{page:'projects' as const,id:x.id},data:x})),
    ...db.materials.map(x=>({key:x.id,name:value(x.name,lang),type:'material',route:{page:'materials' as const,id:x.id},data:x})),
    ...db.suppliers.map(x=>({key:x.id,name:value(x.name,lang),type:'supplier',route:{page:'suppliers' as const,id:x.id},data:x})),
    ...db.documents.map(x=>({key:x.id,name:x.name,type:'document',route:{page:'documents' as const,id:x.id},data:x}))
  ].filter(x=>matchText(query,x.data)).slice(0,10)
  const notifications=db.documents.filter(d=>d.status==='review').length+db.purchases.filter(p=>purchaseStatus(db,p)==='overdue').length
  const current=route.page==='projects'?db.projects.find(p=>p.id===route.id):null
  return <Context.Provider value={{db,lang,route,go,act,setLang,save}}><div className="shell">
    {mobile&&<button className="mobile-scrim" aria-label={t('close')} onClick={()=>setMobile(false)}/>}
    <aside className={'sidebar'+(mobile?' sidebar-open':'')}>
      <button className="brand" aria-label="Kark" onClick={()=>go({page:'overview'})}><span className="brand-mark"><span/><span/><span/></span><span className="wordmark">kark<span>.</span></span></button>
      <div className="workspace-picker">
        <button className="workspace-toggle" aria-expanded={menu==='workspace'} onClick={()=>setMenu(menu==='workspace'?'':'workspace')}><span className="workspace-icon"><Building2 size={18}/></span><span className="workspace-name"><strong>{value(db.company.name,lang)}</strong><small>{t('organization')}</small></span><ChevronDown size={15}/></button>
        {menu==='workspace'&&<div className="workspace-choice"><button onClick={()=>setMenu('')}>{value(db.company.name,lang)} <Check size={16}/></button></div>}
      </div>
      <span className="nav-label">{t('workspace')}</span>
      <nav aria-label={t('navigation')}>{nav.map(({key,icon:Icon})=><button key={key} className={'nav-item'+(route.page===key?' nav-active':'')} aria-current={route.page===key?'page':undefined} onClick={()=>go({page:key})}><Icon size={19}/><span>{t(key)}</span>{route.page===key&&<span className="nav-indicator"/>}</button>)}</nav>
      <div className="side-bottom">
        <button className={'nav-item'+(route.page==='settings'?' nav-active':'')} onClick={()=>go({page:'settings'})}><Settings2 size={19}/><span>{t('settings')}</span></button>
        <div className="demo-card"><span className="demo-status"/><span>{t('demo')}</span></div>
        <div className="profile"><span className="avatar">{lang==='hy'?'ԱՄ':'AM'}</span><span><strong>{t('person')}</strong><small>{t('owner')}</small></span></div>
      </div>
    </aside>
    <div className="main-shell">
      <header className="topbar">
        <div className="breadcrumb"><button className="icon-button mobile-menu" aria-label={t('navigation')} onClick={()=>setMobile(v=>!v)}><Menu size={22}/></button><span className="breadcrumb-root">Kark</span><ChevronRight className="breadcrumb-chevron" size={14}/><strong>{t(route.page==='alerts'?'attention':route.page)}</strong>{current&&<><ChevronRight size={14}/><span className="crumb-project">{value(current.name,lang)}</span></>}</div>
        <div className="toolbar">
          <button className="top-search" onClick={()=>{setMenu('search');setQuery('')}}><Search size={17}/><span>{t('search')}</span><kbd>Ctrl K</kbd></button>
          <div className="toolbar-divider"/>
          <div className="top-menu"><button className="language-button" aria-label={t('changeLanguage')} aria-expanded={menu==='language'} onClick={()=>setMenu(menu==='language'?'':'language')}><Globe2 size={17}/><span>{lang==='hy'?'ՀՅ':'EN'}</span><ChevronDown className="language-caret" size={13}/></button>{menu==='language'&&<div className="dropdown language-menu"><button onClick={()=>setLang('hy')}>Հայերեն {lang==='hy'&&<Check size={15}/>}</button><button onClick={()=>setLang('en')}>English {lang==='en'&&<Check size={15}/>}</button></div>}</div>
          <button className="icon-button notification" aria-label={t('notifications')} onClick={()=>go({page:'alerts',tab:'overdue'})}><Bell size={19}/>{notifications>0&&<span/>}</button>
          <div className="top-menu"><button className="button primary universal" aria-expanded={menu==='add'} onClick={()=>setMenu(menu==='add'?'':'add')}><Plus size={18}/><span>{t('add')}</span><ChevronDown size={13}/></button>{menu==='add'&&<div className="dropdown add-menu">{actions.map(({kind,icon:Icon})=><button key={kind} onClick={()=>universal(kind)}><Icon size={17}/>{t(kind)}</button>)}</div>}</div>
        </div>
      </header>
      <main className="content" key={route.page+'-'+(route.id??'')}>
        {loadError&&<div className="notice danger" role="alert">{t('failed')}</div>}
        {route.page==='overview'&&<Overview/>}
        {route.page==='alerts'&&<Alerts/>}
        {route.page==='projects'&&<Projects/>}
        {route.page==='materials'&&<Materials/>}
        {route.page==='suppliers'&&<Suppliers/>}
        {route.page==='documents'&&<Documents/>}
        {route.page==='settings'&&<><div className="page-heading"><div><h1>{t('settings')}</h1><p>{t('settingsCopy')}</p></div></div><section className="panel settings-panel"><div><strong>{t('company')}</strong><span>{value(db.company.name,lang)}</span></div><div><strong>{t('language')}</strong><select aria-label={t('language')} value={lang} onChange={e=>setLang(e.target.value as Lang)}><option value="hy">Հայերեն</option><option value="en">English</option></select></div><div><strong>{t('currency')}</strong><span>AMD · ֏</span></div></section></>}
      </main>
    </div>
    {menu==='search'&&<div className="overlay search-overlay" onClick={()=>setMenu('')}><section className="search-dialog" role="dialog" aria-modal="true" aria-label={t('search')} onClick={e=>e.stopPropagation()}><div className="dialog-top"><strong>{t('search')}</strong><button className="icon-button" aria-label={t('close')} onClick={()=>setMenu('')}><X size={20}/></button></div><SearchBox query={query} setQuery={setQuery} global/>{query.trim()?searchResults.length?<div className="search-results">{searchResults.map(x=><button key={x.key} onClick={()=>go(x.route)}><span>{x.name}</span><small>{t(x.type)}</small><ChevronRight size={15}/></button>)}</div>:<Empty title={t('noResults')}/>:<p className="muted search-tip">{t('searchHint')}</p>}</section></div>}
    {action&&<ActionDrawer key={JSON.stringify(action)} action={action} dismiss={()=>setAction(null)}/>}
    {toast&&<div className="toast" role="status"><Check size={17}/>{t('saved')}</div>}
    {!ready&&<span className="sr-only" role="status">{t('loading')}</span>}
  </div></Context.Provider>
}
