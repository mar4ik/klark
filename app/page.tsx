import { connection } from 'next/server'
import Home from './workspace'

export default async function Page() {
  await connection()
  return <Home/>
}
