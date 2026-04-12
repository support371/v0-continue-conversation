import type { Metadata, Viewport } from 'next'
import { Inter, JetBrains_Mono } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { Toaster } from '@/components/ui/sonner'
import './globals.css'

const inter = Inter({ 
  subsets: ["latin"],
  variable: '--font-inter'
});

const jetbrainsMono = JetBrains_Mono({ 
  subsets: ["latin"],
  variable: '--font-jetbrains-mono'
});

export const metadata: Metadata = {
  title: 'Crypto Signal Bot - AI-Powered Trading Signals',
  description: 'Real-time cryptocurrency trading signals powered by AI analysis, market microstructure data, and risk management.',
  generator: 'v0.app',
  manifest: '/manifest.json',
  keywords: ['crypto', 'trading', 'signals', 'AI', 'bitcoin', 'ethereum', 'cryptocurrency'],
  authors: [{ name: 'CryptoSignal' }],
  openGraph: {
    title: 'Crypto Signal Bot - AI-Powered Trading Signals',
    description: 'Real-time cryptocurrency trading signals powered by AI analysis',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Crypto Signal Bot',
    description: 'AI-powered cryptocurrency trading signals',
  },
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#0a0a0f',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`dark ${inter.variable} ${jetbrainsMono.variable} bg-background`}>
      <body className="font-sans antialiased min-h-screen">
        {children}
        <Toaster richColors position="top-right" />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
