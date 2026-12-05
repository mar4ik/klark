import { amount, day, shift, purchaseTotal, type Model, type Material, type Purchase, type Supplier } from './model'

export const categories = ['structure','finish','systems','site'] as const
export const units = ['bag','piece','ton','m','m2','m3','kg','set'] as const
const materialRows: [string,string,string,string,number,string][] = [
  ['Ցեմենտ M500','Cement M500','structure','bag',3250,'CEM I 42.5 N · 50 kg'],
  ['Ամրան A500C Ø12','Rebar A500C Ø12','structure','ton',284000,'A500C · Ø12 mm'],
  ['Բետոն B25','Concrete B25','structure','m3',34700,'C20/25 · S3'],
  ['Բազալտե սալ','Basalt cladding','finish','m2',13900,'600 × 300 × 30 mm'],
  ['Գիպսաստվարաթուղթ','Gypsum board','finish','m2',2750,'12.5 mm · EN 520'],
  ['XPS ջերմամեկուսացում','XPS insulation','finish','m2',3900,'50 mm · 300 kPa'],
  ['Էլեկտրական մալուխ','Electrical cable','systems','m',850,'VVGng-LS 3 × 2.5 mm²'],
  ['Պոլիպրոպիլենային խողովակ','Polypropylene pipe','systems','m',1850,'PPR PN20 · Ø32 mm'],
  ['Ավազ լվացված','Washed sand','structure','m3',7800,'0–4 mm'],
  ['Խիճ գրանիտային','Granite aggregate','structure','m3',11400,'5–20 mm'],
  ['Ցանց եռակցված','Welded mesh','structure','m2',2800,'Ø5 mm · 100 × 100 mm'],
  ['Ամրան A500C Ø16','Rebar A500C Ø16','structure','ton',282000,'A500C · Ø16 mm'],
  ['Բետոն B30','Concrete B30','structure','m3',37900,'C25/30 · S3'],
  ['Տուֆե շարվածքային քար','Tuff masonry block','structure','piece',850,'390 × 190 × 190 mm'],
  ['Գազաբետոնե բլոկ','AAC block','structure','piece',1800,'D500 · 600 × 200 × 250 mm'],
  ['Սալիկի սոսինձ','Tile adhesive','finish','bag',5950,'C2TE · 25 kg'],
  ['Կերամոգրանիտե սալիկ','Porcelain tile','finish','m2',10900,'600 × 600 mm · R10'],
  ['Ներքին ներկ','Interior paint','finish','kg',2700,'Matte · RAL 9010'],
  ['Ջրամեկուսիչ թաղանթ','Waterproofing membrane','finish','m2',3900,'SBS · 4 mm'],
  ['Ալյումինե պատուհան','Aluminium window','finish','m2',119000,'U ≤ 1.6 W/m²K'],
  ['Հանքային բամբակ','Mineral wool','finish','m2',5200,'100 mm · A1'],
  ['Կոյուղու PVC խողովակ','PVC sewer pipe','systems','m',3900,'SN4 · Ø110 mm'],
  ['Ավտոմատ անջատիչ','Circuit breaker','systems','piece',8800,'C16 · 2P · 6 kA'],
  ['Օդափոխման խողովակ','Ventilation duct','systems','m',12700,'Ø200 mm · galvanized'],
  ['Եզրաքար','Concrete curb','site','m',4400,'1000 × 300 × 150 mm'],
  ['Մայթի սալիկ','Concrete pavers','site','m2',7800,'200 × 100 × 60 mm'],
  ['Գեոտեքստիլ','Geotextile','site','m2',720,'200 g/m²'],
  ['Դրենաժային խողովակ','Drainage pipe','site','m',2350,'HDPE · Ø110 mm'],
  ['Մետաղական ցանկապատ','Metal fence','site','m',22500,'2 m · galvanized'],
  ['Հրդեհային դուռ','Fire door','systems','set',245000,'EI60 · 950 × 2050 mm']
]
export const documentTypes = ['estimate','specification','photo','certificate','quotation','order','invoice','delivery','contract','receipt','other'] as const
export const sampleFiles = [
  { key:'estimate', name:'EST-014 · Arabkir estimate.pdf', type:'estimate', path:'/samples/estimate.pdf' },
  { key:'invoice', name:'INV-208 · Arma Cement.pdf', type:'invoice', path:'/samples/invoice.pdf' },
  { key:'quotation', name:'QT-041 · StoneWorks.pdf', type:'quotation', path:'/samples/quotation.pdf' },
  { key:'specification', name:'SPEC-012 · Rebar A500C.pdf', type:'specification', path:'/samples/specification.pdf' },
  { key:'certificate', name:'QC-034 · Concrete B25.pdf', type:'certificate', path:'/samples/certificate.pdf' }
] as const

export function seed(): Model {
  const today=day()
  const ago=(n:number)=>shift(today,-n)
  const materials: Material[] = materialRows.map(([hy,en,category,unit,,spec],i)=>({id:'m'+(i+1),name:[hy,en],category,unit,spec}))
  const supplierNames = [['Արմա Ցեմենտ','Arma Cement'],['Մետաղ Շին','Metal Shin'],['Բետոն Պրո','Beton Pro'],['Սթոուն Վորքս','StoneWorks'],['Էկո Շին','Eco Shin'],['Էլեկտրա Գրուպ','Electra Group'],['Հիդրո Շին','Hydro Shin'],['Արարատ Շինանյութ','Ararat Materials']] as const
  const suppliers: Supplier[] = supplierNames.map(([hy,en],i)=>({id:'s'+(i+1),name:[hy,en],location:i===3?['Աբովյան','Abovyan']:['Երևան','Yerevan'], contact:['Արամ','Մարիամ','Գոռ','Անի','Հայկ','Լիլիթ','Դավիթ','Նարե'][i],phone:'+374 10 55 20 '+(10+i),email:'sales@'+en.toLowerCase().replaceAll(' ','-')+'.example'}))
  const db: Model = {
    version:1, company:{id:'arev',name:['Արև Շին','Arev Construction']}, materials,suppliers,
    projects:[
      {id:'p1',name:['Արաբկիր Ռեզիդենս','Arabkir Residence'],location:['Արաբկիր, Երևան','Arabkir, Yerevan'],budget:480000000,status:'active',created:ago(178)},
      {id:'p2',name:['Դալմա Փարք','Dalma Park'],location:['Մալաթիա-Սեբաստիա, Երևան','Malatia-Sebastia, Yerevan'],budget:320000000,status:'active',created:ago(130)},
      {id:'p3',name:['Կասկադ Տեռաս','Cascade Terrace'],location:['Կենտրոն, Երևան','Kentron, Yerevan'],budget:245000000,status:'active',created:ago(115)},
      {id:'p4',name:['Նորք Հիլզ','Nork Hills'],location:['Նորք-Մարաշ, Երևան','Nork-Marash, Yerevan'],budget:160000000,status:'completed',created:ago(260)}
    ],
    requirements:[],purchases:[],deliveries:[],invoices:[],payments:[],documents:[],activity:[]
  }
  db.requirements = db.projects.flatMap((p,index)=>materials.slice(index*3,index*3+10).map((m,i)=>({id:p.id+'-'+m.id,project:p.id,material:m.id,qty:m.unit==='ton'?110:750+i*65,needed:shift(today,i*3+8)})))
  function purchase(n:number, project:string, supplier:string, order:number, due:number, rows:[number,number,number][], delivery?:number, fraction=1) {
    const p: Purchase = {id:String(1000+n),project,supplier,date:ago(order),expected:ago(due),discount:n%4===0?250:0,tax:2000,lines:rows.map(([m,qty,price],i)=>({id:`l${n}-${i}`,material:'m'+m,qty,price}))}
    db.purchases.push(p)
    if (delivery!==undefined) db.deliveries.push({id:'g'+n,purchase:p.id,date:ago(delivery),lines:p.lines.map(l=>({line:l.id,qty:Math.round(l.qty*fraction*1000)/1000}))})
    if (delivery!==undefined && fraction===1 && n%5!==0 && n!==18) {
      const totals=purchaseTotal(p)
      let cumulative=0
      const invoiceLines=p.lines.map((line,i)=>{
        const start=cumulative
        cumulative+=amount(line.qty,line.price)
        const share=(subtotal:number)=>BigInt(subtotal)*BigInt(totals.total)/BigInt(totals.subtotal)
        return {id:'il'+n+'-'+i,purchase:p.id,project,material:line.material,amount:Number(share(cumulative)-share(start))}
      })
      const invoice = {id:'i'+n,supplier,number:'INV-'+(190+n),date:ago(delivery),lines:invoiceLines}
      db.invoices.push(invoice)
      if (n%4!==1) db.payments.push({id:'pay'+n,supplier,reference:'PAY-'+(390+n),date:ago(Math.max(delivery-4,0)),allocations:[{invoice:invoice.id,amount:Math.round(purchaseTotal(p).total*(n%3===0?0.55:1))}]})
    }
  }
  purchase(1,'p4','s1',171,162,[[1,3500,2940]],163)
  purchase(2,'p4','s2',166,149,[[2,68,267000],[12,48,264000]],153)
  purchase(3,'p4','s3',155,145,[[3,520,32300],[13,310,35700]],143)
  purchase(4,'p1','s1',145,136,[[1,6500,3100]],138)
  purchase(5,'p1','s2',131,111,[[2,102,269000],[12,67,272000]],112)
  purchase(6,'p2','s3',117,101,[[3,590,33400],[13,370,36900]],106)
  purchase(7,'p1','s1',108,101,[[1,5400,3150]],102)
  purchase(8,'p3','s4',98,83,[[4,1300,12500],[17,480,10800]],77)
  purchase(9,'p1','s3',91,74,[[3,790,33800]],78)
  purchase(10,'p2','s8',88,77,[[1,3500,3190],[9,430,7800]],75)
  purchase(11,'p2','s2',77,57,[[2,114,284000],[12,72,277000]],59)
  purchase(12,'p1','s5',70,65,[[5,1900,2750],[6,2400,3900],[21,430,5200]],64)
  purchase(13,'p2','s8',61,49,[[1,5000,3220],[14,4100,850]],50)
  purchase(14,'p3','s6',56,42,[[7,3700,820],[23,400,8800]],43)
  purchase(15,'p2','s3',51,44,[[3,620,34800],[13,540,37300]],43)
  purchase(16,'p1','s1',41,35,[[1,3900,3190]],36)
  purchase(17,'p2','s7',37,23,[[8,1520,1850],[22,900,3900],[28,600,2350]],22)
  purchase(18,'p1','s1',28,20,[[1,4200,3290]],21)
  purchase(19,'p3','s4',21,14,[[4,910,13900]],12)
  purchase(20,'p2','s2',16,2,[[2,84,302000],[12,53,289000]],4,0.5)
  purchase(21,'p1','s3',12,3,[[3,430,34700]],7,0.4)
  purchase(22,'p3','s6',8,-3,[[7,3000,930],[23,620,8900]])
  purchase(23,'p1','s4',5,-6,[[4,1100,13900]])
  purchase(24,'p2','s8',4,-9,[[25,410,4400],[26,850,7800],[27,900,720]])
  const projects = ['p1','p1','p3','p2','p1']
  db.documents = sampleFiles.map((f,i)=>({id:'doc'+i,name:f.name,type:f.type,mime:'application/pdf',date:ago([1,0,2,5,6][i]),status:i<2?'review':'linked',sample:f.key,links:[{entity:'project',id:projects[i]},...(i===1?[{entity:'supplier' as const,id:'s1'},{entity:'purchase' as const,id:'1018'},{entity:'material' as const,id:'m1'}]:i===2?[{entity:'supplier' as const,id:'s4'},{entity:'material' as const,id:'m4'}]:i===3?[{entity:'material' as const,id:'m2'}]:i===4?[{entity:'material' as const,id:'m3'},{entity:'supplier' as const,id:'s3'}]:[])]}))
  db.activity = [
    {id:'a1',type:'uploaded',name:'INV-208 · Arma Cement.pdf',date:today,links:[{entity:'project',id:'p1'}]},
    {id:'a2',type:'deliveredEvent',name:['Բետոն B25','Concrete B25'],date:ago(7),links:[{entity:'project',id:'p1'},{entity:'purchase',id:'1021'}]},
    {id:'a3',type:'orderedEvent',name:['Բազալտե սալ','Basalt cladding'],date:ago(5),links:[{entity:'project',id:'p1'},{entity:'purchase',id:'1023'}]}
  ].sort((a,b)=>b.date.localeCompare(a.date)) as Model['activity']
  return db
}
