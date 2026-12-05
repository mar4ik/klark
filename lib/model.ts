import { z } from 'zod'

export type Label = string | [hy: string, en: string]
export type Lang = 'hy' | 'en'
export type Project = { id: string; name: Label; location: Label; budget: number; status: 'active' | 'completed' | 'planned'; created: string }
export type Material = { id: string; name: Label; category: string; unit: string; spec: Label }
export type Requirement = { id: string; project: string; material: string; qty: number; needed: string }
export type Supplier = { id: string; name: Label; location: Label; contact: string; phone: string; email: string }
export type PurchaseLine = { id: string; material: string; qty: number; price: number }
export type Purchase = { id: string; project: string; supplier: string; date: string; expected: string; discount: number; tax: number; lines: PurchaseLine[] }
export type Delivery = { id: string; purchase: string; date: string; lines: { line: string; qty: number }[] }
export type Invoice = { id: string; supplier: string; number: string; date: string; lines: { id: string; purchase: string; project: string; material: string; amount: number }[] }
export type Payment = { id: string; supplier: string; date: string; reference: string; allocations: { invoice: string; amount: number }[] }
export const docTypes = ['estimate','specification','photo','certificate','quotation','order','invoice','delivery','contract','receipt','other'] as const
export type DocType = typeof docTypes[number]
export type Entity = 'project' | 'supplier' | 'material' | 'purchase' | 'invoice' | 'payment'
export type Link = { entity: Entity; id: string }
export type Document = { id: string; name: string; type: DocType; mime: string; date: string; status: 'review' | 'linked'; links: Link[]; sample?: string }
export type Activity = { id: string; type: string; name: Label; date: string; links: Link[] }
export type Model = { version: 1; company: { id: string; name: Label }; projects: Project[]; materials: Material[]; suppliers: Supplier[]; requirements: Requirement[]; purchases: Purchase[]; deliveries: Delivery[]; invoices: Invoice[]; payments: Payment[]; documents: Document[]; activity: Activity[] }

export const id = () => crypto.randomUUID()
export const day = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Yerevan' })
const dayMs = 86400000
export const days = (a: string, b: string) => Math.round((Date.parse(a) - Date.parse(b)) / dayMs)
export const shift = (d: string, n: number) => new Date(Date.parse(d) + n * dayMs).toISOString().slice(0,10)
export const value = (label: Label, lang: Lang) => typeof label === 'string' ? label : label[lang === 'hy' ? 0 : 1]
export const uniqueLinks = (links: Link[]) => links.filter((link, index) => links.findIndex(x => x.entity === link.entity && x.id === link.id) === index)
export const names = (db: Model, link: Link, lang: Lang) => {
  switch (link.entity) {
    case 'project': return value(db.projects.find(x => x.id === link.id)?.name ?? '…',lang)
    case 'supplier': return value(db.suppliers.find(x => x.id === link.id)?.name ?? '…',lang)
    case 'material': return value(db.materials.find(x => x.id === link.id)?.name ?? '…',lang)
    case 'purchase': return purchaseNumber(link.id)
    case 'invoice': return db.invoices.find(x => x.id === link.id)?.number ?? '…'
    case 'payment': return db.payments.find(x => x.id === link.id)?.reference || '֏' + link.id.slice(0,6)
  }
}
export const purchaseNumber = (key: string) => 'PO-' + key.slice(0,8).toUpperCase()
function roundRatio(value:number,multiplier:number,divisor:number) {
  if (![value,multiplier].every(Number.isSafeInteger) || value<0 || multiplier<0) return 0
  return Number((BigInt(value)*BigInt(multiplier)+BigInt(divisor/2))/BigInt(divisor))
}
export const amount = (qty: number, price: number) => roundRatio(Math.round(qty * 1000),price,1000)
export const purchaseTotal = (p: Purchase) => {
  const subtotal = p.lines.reduce((s, l) => s + amount(l.qty,l.price),0)
  const discount = roundRatio(subtotal,p.discount,10000)
  const tax = roundRatio(subtotal-discount,p.tax,10000)
  return { subtotal, discount, tax, total: subtotal - discount + tax }
}
export const received = (db: Model, purchase: string, line: string) => db.deliveries.filter(d => d.purchase === purchase).flatMap(d => d.lines).filter(l => l.line === line).reduce((s,l) => s + Math.round(l.qty * 1000),0) / 1000
export const remaining = (db: Model, p: Purchase, l: PurchaseLine) => Math.max(0, Math.round((l.qty - received(db,p.id,l.id)) * 1000) / 1000)
export function purchaseStatus(db: Model,p: Purchase) {
  if (p.lines.every(l=>remaining(db,p,l) === 0)) return 'delivered'
  if (p.expected && p.expected < day()) return 'overdue'
  if (p.lines.some(l=>received(db,p.id,l.id) > 0)) return 'partial'
  return 'ordered'
}
export const invoiceTotal = (invoice: Invoice) => invoice.lines.reduce((s,l)=>s+l.amount,0)
export const allocated = (db: Model,key: string) => db.payments.flatMap(p=>p.allocations).filter(a=>a.invoice===key).reduce((s,a)=>s+a.amount,0)
export const balance = (db: Model,i: Invoice) => invoiceTotal(i)-allocated(db,i.id)
export function invoiceShare(invoice: Invoice, paid: number, include: (line: Invoice['lines'][number])=>boolean) {
  const total = invoiceTotal(invoice)
  let cumulative = 0
  let invoiced = 0
  let allocated = 0
  for (const line of invoice.lines) {
    const start = cumulative
    cumulative += line.amount
    if (!include(line)) continue
    invoiced += line.amount
    if (total) allocated += Number(BigInt(cumulative) * BigInt(paid) / BigInt(total) - BigInt(start) * BigInt(paid) / BigInt(total))
  }
  return {invoiced,paid:allocated,outstanding:invoiced-allocated}
}
export function financials(db: Model, project?: string) {
  const planned = db.projects.filter(p=>!project||p.id===project).reduce((s,p)=>s+p.budget,0)
  const committed = db.purchases.filter(p=>!project||p.project===project).reduce((s,p)=>s+purchaseTotal(p).total,0)
  let invoiced = 0
  let paid = 0
  for (const invoice of db.invoices) {
    const share=invoiceShare(invoice,allocated(db,invoice.id),line=>!project||line.project===project)
    invoiced+=share.invoiced
    paid+=share.paid
  }
  return {planned,committed,invoiced,paid,outstanding:invoiced-paid,uncommitted:planned-committed}
}

export function history(db: Model, material: string) {
  const records = db.purchases.flatMap(p => p.lines.filter(l=>l.material===material).map(l=>({p,l}))).sort((a,b)=>b.p.date.localeCompare(a.p.date))
  if (!records.length) return null
  const prices = records.map(r=>r.l.price)
  const distinct = [...new Set(records.map(r=>r.p.supplier))]
  const suppliers = distinct.map(supplier=>{
    const purchases = [...new Map(records.filter(r=>r.p.supplier===supplier).map(r=>[r.p.id,r.p])).values()]
    const completions = purchases.flatMap(p=>{
      if (purchaseStatus(db,p)!=='delivered') return []
      const deliveries=db.deliveries.filter(d=>d.purchase===p.id).sort((a,b)=>a.date.localeCompare(b.date))
      const last = deliveries.at(-1)
      return last ? [{lead:days(last.date,p.date), onTime:p.expected ? last.date<=p.expected : null}] : []
    })
    const dated = completions.filter(c=>c.onTime !== null)
    return {supplier,count:completions.length,dated:dated.length,lead:completions.length ? Math.ceil(completions.reduce((s,c)=>s+c.lead,0)/completions.length) : null,onTime:dated.length ? Math.round(dated.filter(c=>c.onTime).length/dated.length*100) : null}
  })
  const recommended = suppliers.filter(s=>s.count>=2 && s.dated>=2).sort((a,b)=>(b.onTime??0)-(a.onTime??0)||(a.lead??0)-(b.lead??0))[0]
  return {records, min:Math.min(...prices),max:Math.max(...prices),latest:prices[0],average:Math.round(prices.reduce((s,v)=>s+v,0)/prices.length),change:prices.length>1&&prices[1]>0 ? (prices[0]-prices[1])/prices[1]*100 : null,suppliers,recommended}
}

export const moneyInput = z.number().int().min(0).max(1_000_000_000_000)
export const qtyInput = z.number().positive().max(1_000_000).refine(n=>Math.abs(n*1000-Math.round(n*1000))<0.000001)
export function validatePurchase(p: Purchase) {
  return p.lines.length>0 && p.lines.length<=100 && p.lines.every(l=>l.material&&qtyInput.safeParse(l.qty).success&&moneyInput.safeParse(l.price).success&&amount(l.qty,l.price)<=1_000_000_000_000) && Number.isInteger(p.discount) && p.discount>=0 && p.discount<=10000 && Number.isInteger(p.tax) && p.tax>=0 && p.tax<=10000 && (!p.expected||p.expected>=p.date)
}
