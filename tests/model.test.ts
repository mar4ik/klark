import { test } from 'node:test'
import assert from 'node:assert/strict'
import { amount, balance, day, financials, history, purchaseStatus, purchaseTotal, remaining, shift, validatePurchase, type Purchase } from '../lib/model'
import { seed } from '../lib/seed'

test('AMD calculations round measured quantities, discount, and tax in order',()=>{
  const p:Purchase={id:'p',project:'p1',supplier:'s1',date:day(),expected:'',discount:500,tax:2000,lines:[{id:'a',material:'m1',qty:2.125,price:3450},{id:'b',material:'m2',qty:3,price:6850}]}
  assert.equal(amount(2.125,3450),7331)
  assert.deepEqual(purchaseTotal(p),{subtotal:27881,discount:1394,tax:5297,total:31784})
  assert.equal(validatePurchase(p),true)
  assert.equal(validatePurchase({...p,expected:shift(day(),-1)}),false)
  assert.equal(validatePurchase({...p,lines:[{...p.lines[0],qty:0.0001}]}),false)
})
test('split invoice allocations round deterministically and roll up exactly',()=>{
  const db=seed()
  db.purchases=[]
  db.invoices=[{id:'i',supplier:'s1',number:'001',date:day(),lines:[{id:'l1',purchase:'',project:'p1',material:'m1',amount:101},{id:'l2',purchase:'',project:'p2',material:'m1',amount:99}]}]
  db.payments=[{id:'pay',supplier:'s1',date:day(),reference:'partial',allocations:[{invoice:'i',amount:123}]}]
  assert.equal(financials(db).paid,123)
  assert.equal(financials(db).outstanding,77)
  assert.equal(financials(db,'p1').paid+financials(db,'p2').paid,123)
  assert.equal(balance(db,db.invoices[0]),77)
  assert.equal(financials(db).committed,0)
})
test('partial deliveries preserve outstanding quantities and seed recommendations use fulfilled orders',()=>{
  const db=seed()
  const p=db.purchases.find(p=>p.id==='1020')!
  assert.equal(purchaseStatus(db,p),'overdue')
  assert.equal(remaining(db,p,p.lines[0]),42)
  assert.equal(history(db,'m1')?.latest,3290)
  assert.equal(history(db,'m1')?.recommended?.supplier,'s1')
  assert.equal(history(db,'m30'),null)
  assert.equal(history(db,'m5')?.recommended,undefined)
})
