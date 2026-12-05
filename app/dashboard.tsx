'use client'
import { useEffect, useRef, useState } from 'react'
import { Activity as ActivityIcon, ArrowDownLeft, ArrowUpRight, Building2, CalendarDays, ChevronDown, ChevronRight, CircleAlert, FileCheck2, FileText, FolderKanban, Plus, ReceiptText, ShoppingCart, TrendingUp, Truck, Wallet } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts'
import { Badge, Empty, Heading, Panel, Table, TextAction, useApp } from './ui'
import { balance, day, financials, history, purchaseNumber, purchaseStatus, purchaseTotal, type Model } from '../lib/model'
import { formatDate } from '../lib/i18n'

const financeKeys=['planned','committed','invoiced','paid','outstanding','uncommitted'] as const
export function FinanceMetrics({project}:{project?:string}) {
  const {db,t,money}=useApp()
  const f=financials(db,project)
  return <div className="finance-metrics">{financeKeys.map(k=><div className="finance-metric" key={k}><span>{t(k==='planned'?'budget':k)}</span><strong>{money(f[k])}</strong></div>)}</div>
}
function alertData(db:Model){
  const overdue=db.purchases.filter(p=>purchaseStatus(db,p)==='overdue')
  const upcoming=db.purchases.filter(p=>p.expected>=day()&&purchaseStatus(db,p)!=='delivered').sort((a,b)=>a.expected.localeCompare(b.expected))
  const review=db.documents.filter(d=>d.status==='review')
  const prices=db.materials.flatMap(m=>{const h=history(db,m.id);return h&&h.change!==null&&Math.abs(h.change)>=5?[{m,change:h.change,latest:h.latest}]:[]}).sort((a,b)=>Math.abs(b.change)-Math.abs(a.change))
  return {overdue,upcoming,review,prices}
}
const alertOptions=[
  {key:'overdue',label:'overdueDeliveries',icon:Truck,tone:'rose'},
  {key:'upcoming',label:'upcomingDeliveries',icon:CalendarDays,tone:'sage'},
  {key:'review',label:'reviewDocs',icon:FileCheck2,tone:'amber'},
  {key:'prices',label:'priceAlerts',icon:TrendingUp,tone:'violet'}
] as const

export function Overview(){
  const {db,t,go,act,short,money,date,lang}=useApp()
  const [period,setPeriod]=useState(6)
  const chartRef=useRef<HTMLDivElement>(null)
  const [chartSize,setChartSize]=useState({width:600,height:195})
  useEffect(()=>{
    const chart=chartRef.current
    if(!chart)return
    const measure=()=>setChartSize({width:Math.max(1,chart.clientWidth-14),height:chart.clientHeight})
    const observer=new ResizeObserver(measure)
    observer.observe(chart)
    return ()=>observer.disconnect()
  },[])
  const active=db.projects.filter(p=>p.status==='active')
  const f=financials(db)
  const alerts=alertData(db)
  const kpis=[
    {label:'activeProjects',value:String(active.length),hint:db.projects.length+' '+t('totalProjects'),icon:FolderKanban,tone:'sage',click:()=>go({page:'projects'})},
    {label:'budget',value:short(f.planned),hint:t('allProjects'),icon:Wallet,tone:'sage',click:()=>go({page:'projects'})},
    {label:'committed',value:short(f.committed),hint:Math.round(f.committed/(f.planned||1)*100)+'% '+t('ofBudget'),icon:ShoppingCart,tone:'slate',click:()=>go({page:'projects'})},
    {label:'outstanding',value:short(f.outstanding),hint:db.invoices.filter(i=>balance(db,i)>0).length+' '+t('paymentsDue'),icon:ReceiptText,tone:'amber',click:()=>go({page:'projects',tab:'balances'})}
  ]
  const d=new Date(day()+'T00:00:00Z')
  const series=Array.from({length:period},(_,i)=>{
    const month=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()-period+i+1,1))
    const end=new Date(Date.UTC(month.getUTCFullYear(),month.getUTCMonth()+1,0)).toISOString().slice(0,10)
    return {month:formatDate(month.toISOString().slice(0,10),lang,{month:'short'}),committed:db.purchases.filter(p=>p.date<=end).reduce((s,p)=>s+purchaseTotal(p).total,0),paid:db.payments.filter(p=>p.date<=end).reduce((s,p)=>s+p.allocations.reduce((a,r)=>a+r.amount,0),0)}
  })
  return <>
    <div className="overview-top"><div className="eyebrow"><span/>{t('dashboard')}</div><span className="date-pill"><CalendarDays size={15}/>{date(day())}</span></div>
    <Heading title={t('greeting')} description={t('intro')} actions={<button className="button outline intro-action" onClick={()=>act({kind:'newProject'})}><Plus size={17}/>{t('newProject')}</button>}/>
    <div className="kpis">{kpis.map(({label,value,hint,icon:Icon,tone,click})=><button className="kpi" key={label} onClick={click}><span className="kpi-top"><span className={'tile-icon tone-'+tone}><Icon size={19}/></span><ArrowUpRight size={17} className="kpi-arrow"/></span><span className="kpi-label">{t(label)}</span><strong className="kpi-value" title={label==='budget'?money(f.planned):label==='committed'?money(f.committed):label==='outstanding'?money(f.outstanding):undefined}>{value}</strong><small>{hint}</small></button>)}</div>
    <div className="dashboard-grid">
      <Panel className="chart-panel" title={t('financialTrend')} description={t('trendCopy')} action={<label className="select-wrap"><select aria-label={t('financialTrend')} value={period} onChange={e=>setPeriod(Number(e.target.value))}><option value={6}>{t('sixMonths')}</option><option value={3}>{t('threeMonths')}</option></select><ChevronDown size={13}/></label>}>
        <div className="chart-legend"><span><i className="legend-green"/>{t('committed')}</span><span><i className="legend-light"/>{t('paid')}</span></div>
        <div className="chart-area" ref={chartRef}><AreaChart width={chartSize.width} height={chartSize.height} data={series} margin={{top:8,right:9,left:0,bottom:0}}>
          <defs><linearGradient id="commit-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#6da28b" stopOpacity={0.27}/><stop offset="100%" stopColor="#6da28b" stopOpacity={0.03}/></linearGradient></defs>
          <CartesianGrid vertical={false} stroke="#e8ede8" strokeDasharray="4 4"/>
          <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{fill:'#738178',fontSize:11}} tickMargin={10}/>
          <YAxis width={64} tickLine={false} axisLine={false} tick={{fill:'#738178',fontSize:10}} tickFormatter={v=>v===0?'0':short(Number(v)).replace(' ֏','')}/>
          <Tooltip formatter={(v,k)=>[money(Number(v)),t(String(k))]} contentStyle={{border:'1px solid #dde6de',borderRadius:12,fontSize:12}}/>
          <Area type="monotone" dataKey="committed" stroke="#2f7759" strokeWidth={2.6} fill="url(#commit-fill)" isAnimationActive={false} activeDot={{r:4}}/>
          <Area type="monotone" dataKey="paid" stroke="#8eb19d" strokeWidth={2.2} strokeDasharray="5 4" fill="transparent" isAnimationActive={false}/>
        </AreaChart></div>
        <div className="chart-totals">{(['invoiced','paid','uncommitted'] as const).map(k=><div key={k}><span>{t(k)}</span><strong title={money(f[k])}>{short(f[k])}</strong></div>)}</div>
      </Panel>
      <Panel className="attention-panel" title={t('attention')} description={t('attentionCopy')} action={<span className="attention-symbol"><CircleAlert size={19}/></span>}>
        <div className="alert-list">{alertOptions.map(({key,label,icon:Icon,tone})=><button className="alert-row" key={key} onClick={()=>go({page:'alerts',tab:key})}><span className={'tile-icon tone-'+tone}><Icon size={17}/></span><span className="alert-title">{t(label)}</span><span className={'alert-count tone-'+tone}>{alerts[key].length}</span><ChevronRight className="alert-arrow" size={16}/></button>)}</div>
        <div className="panel-footer"><TextAction onClick={()=>go({page:'alerts',tab:'overdue'})}>{t('viewAll')}</TextAction></div>
      </Panel>
    </div>
    <div className="dashboard-grid lower-grid">
      <Panel title={t('projectSnapshot')} description={t('projectCopy')} action={<TextAction onClick={()=>go({page:'projects'})}>{t('viewAll')}</TextAction>}>
        <Table head={[t('project'),t('status'),t('progress')]} rows={active.map((p,i)=>{
          const committed=financials(db,p.id).committed;const progress=p.budget?Math.round(committed/p.budget*100):0
          return {key:p.id,open:()=>go({page:'projects',id:p.id}),cells:[<span className="project-cell" key="project"><span className={'tile-icon tone-'+['sage','slate','amber'][i%3]}><Building2 size={16}/></span><span><strong>{typeof p.name==='string'?p.name:p.name[lang==='hy'?0:1]}</strong><small>{typeof p.location==='string'?p.location:p.location[lang==='hy'?0:1]}</small></span></span>,<Badge key="active" status={p.status}/>,<span className="progress-cell" key="progress"><span className="progress-track"><span style={{width:Math.min(100,progress)+'%'}}/></span><small>{progress}%</small></span>]}
        })}/>
      </Panel>
      <Panel className="activity-panel" title={t('activity')} action={<ActivityIcon size={17} className="muted"/>}>
        <div className="activity-list">{db.activity.slice(0,4).map((a,i)=><button className="activity-row" key={a.id} onClick={()=>{const p=a.links.find(l=>l.entity==='project');const doc=a.links.find(l=>l.entity==='purchase');const file=a.links.find(l=>l.entity==='invoice');if(doc&&p)go({page:'projects',id:p.id,tab:'purchases',record:doc.id});else if(p)go({page:'projects',id:p.id,tab:a.type==='uploaded'||file?'documents':'overview'});else go({page:'projects'})}}><span className={'tile-icon tone-'+['slate','sage','amber'][i%3]}>{a.type==='uploaded'?<FileText size={16}/>:a.type==='deliveredEvent'?<Truck size={16}/>:<ArrowDownLeft size={16}/>}</span><span><strong>{t(a.type)}</strong><small>{typeof a.name==='string'?a.name:a.name[lang==='hy'?0:1]}</small></span><time>{a.date===day()?t('today'):date(a.date)}</time></button>)}</div>
      </Panel>
    </div>
    <div className="quick-actions"><span>{t('quickActions')}</span><button className="button outline" onClick={()=>act({kind:'newPurchase'})}><ShoppingCart size={16}/>{t('newPurchase')}</button><button className="button outline" onClick={()=>act({kind:'upload'})}><FileText size={16}/>{t('upload')}</button><button className="button outline" onClick={()=>act({kind:'newMaterial'})}><Plus size={16}/>{t('newMaterial')}</button></div>
  </>
}

export function Alerts(){
  const {db,t,route,go,name,date,money}=useApp()
  const data=alertData(db)
  const tab=alertOptions.find(x=>x.key===route.tab)?.key??'overdue'
  return <><Heading title={t('attention')} description={t('attentionCopy')} back={{page:'overview'}}/><div className="tabs">{alertOptions.map(a=><button key={a.key} className={tab===a.key?'selected':''} onClick={()=>go({page:'alerts',tab:a.key})}>{t(a.label)} <span>{data[a.key].length}</span></button>)}</div>
  <Panel>{tab==='review'?<Table head={[t('document'),t('fileType'),t('date')]} rows={data.review.map(d=>({key:d.id,cells:[d.name,t(d.type),date(d.date)],open:()=>go({page:'documents',id:d.id})}))}/>:tab==='prices'?<Table head={[t('material'),t('latestPrice'),t('change')]} rows={data.prices.map(x=>({key:x.m.id,cells:[name(x.m.name),money(x.latest),`${x.change>0?'+':''}${x.change.toFixed(1)}%`],open:()=>go({page:'materials',id:x.m.id})}))}/>:data[tab].length?<Table head={[t('purchase'),t('project'),t('supplier'),t('expected'),t('status')]} rows={data[tab].map(p=>({key:p.id,cells:[purchaseNumber(p.id),name(db.projects.find(x=>x.id===p.project)?.name??'—'),name(db.suppliers.find(x=>x.id===p.supplier)?.name??'—'),date(p.expected),<Badge status={purchaseStatus(db,p)} key="status"/>],open:()=>go({page:'projects',id:p.project,tab:'purchases',record:p.id})}))}/>:<Empty title={t('noAction')}/>}</Panel></>
}
