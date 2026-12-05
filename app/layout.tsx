import type { Metadata } from 'next'
import './globals.css'
export const metadata: Metadata = {title:'Kark — Construction Intelligence',description:'Construction operations, procurement and project intelligence.'}
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="hy"><body>{children}</body></html>
}
