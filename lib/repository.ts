import type { Model } from './model'
import { seed } from './seed'

const open = () => new Promise<IDBDatabase>((resolve,reject)=>{
  const request = indexedDB.open('kark-demo',1)
  request.onupgradeneeded = () => {
    request.result.createObjectStore('workspace')
    request.result.createObjectStore('originals')
  }
  request.onsuccess = () => resolve(request.result)
  request.onerror = () => reject(request.error)
})

async function run<T>(stores: string[], mode: IDBTransactionMode, callback: (tx: IDBTransaction) => IDBRequest<T>) {
  const db = await open()
  try {
    return await new Promise<T>((resolve,reject)=>{
      const tx = db.transaction(stores,mode)
      const request = callback(tx)
      tx.oncomplete = () => resolve(request.result)
      tx.onabort = () => reject(tx.error ?? new Error('Transaction aborted'))
    })
  } finally { db.close() }
}

export interface WorkspaceRepository {
  read(): Promise<Model>
  update(change: (current: Model) => Model, original?: { id: string; blob: Blob }): Promise<Model>
  original(id: string): Promise<Blob | undefined>
}

export const repository: WorkspaceRepository = {
  async read() {
    return (await run<Model | undefined>(['workspace'],'readonly',tx=>tx.objectStore('workspace').get('company'))) ?? seed()
  },
  async update(change, original) {
    const db = await open()
    try {
      return await new Promise<Model>((resolve,reject)=>{
        const tx = db.transaction(['workspace','originals'],'readwrite')
        const records = tx.objectStore('workspace')
        const read = records.get('company')
        let result: Model
        let error: unknown
        read.onsuccess = () => {
          try {
            result = change(read.result ?? seed())
            records.put(result,'company')
            if (original) tx.objectStore('originals').put(original.blob,original.id)
          } catch (failure) { error = failure; tx.abort() }
        }
        tx.oncomplete = () => resolve(result)
        tx.onabort = () => reject(error ?? tx.error ?? new Error('Transaction aborted'))
      })
    } finally { db.close() }
  },
  original(key) { return run<Blob | undefined>(['originals'],'readonly',tx=>tx.objectStore('originals').get(key)) }
}
