import { IBM_Plex_Sans, Source_Serif_4 } from 'next/font/google'
import './globals.css'

const sans = IBM_Plex_Sans({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-sans' })
const serif = Source_Serif_4({ subsets: ['latin'], variable: '--font-serif' })

export const metadata = {
  title: {
    default: 'NyayaSaar',
    template: 'NyayaSaar | %s',
  },
  description:
    'Upload a court judgment PDF and get a structured summary, legal citations, similar cases and hearing dates in one place.',
  keywords: ['court judgment summary', 'legal citations', 'district courts', 'NyayaSaar'],
}

export const viewport = {
  themeColor: '#2f1628',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${sans.variable} ${serif.variable}`}>
      <body>{children}</body>
    </html>
  )
}
