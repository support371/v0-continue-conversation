'use client'

import { TrendingUp, TrendingDown } from 'lucide-react'
import type { CryptoPrice } from '@/types/crypto'

interface PriceTickerProps {
  prices: CryptoPrice[]
  selectedSymbol: string
  onSelectSymbol: (symbol: string) => void
}

const CRYPTO_ICONS: Record<string, string> = {
  BTC: '₿',
  ETH: 'Ξ',
  SOL: '◎',
  XRP: '✕',
  ADA: '₳',
  DOGE: 'Ð',
}

function formatPrice(price: number): string {
  if (price >= 1000) {
    return price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }
  if (price >= 1) {
    return price.toFixed(2)
  }
  return price.toFixed(4)
}

function formatChange(change: number): string {
  const sign = change >= 0 ? '+' : ''
  return `${sign}${change.toFixed(2)}%`
}

export function PriceTicker({ prices, selectedSymbol, onSelectSymbol }: PriceTickerProps) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
      {prices.map((crypto) => {
        const isSelected = crypto.symbol === selectedSymbol
        const isPositive = crypto.changePercent24h >= 0
        
        return (
          <button
            key={crypto.symbol}
            onClick={() => onSelectSymbol(crypto.symbol)}
            className={`
              flex-shrink-0 flex items-center gap-3 px-4 py-3 rounded-xl border transition-all
              ${isSelected 
                ? 'bg-primary/10 border-primary/30' 
                : 'bg-card/50 border-border/50 hover:bg-card hover:border-border'
              }
            `}
          >
            <div className={`
              w-10 h-10 rounded-lg flex items-center justify-center text-lg font-bold
              ${isSelected ? 'bg-primary/20 text-primary' : 'bg-muted text-muted-foreground'}
            `}>
              {CRYPTO_ICONS[crypto.symbol] || crypto.symbol[0]}
            </div>
            
            <div className="text-left">
              <div className="flex items-center gap-2">
                <span className="font-semibold">{crypto.symbol}</span>
                <span className="text-xs text-muted-foreground hidden sm:inline">{crypto.name}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm">${formatPrice(crypto.price)}</span>
                <span className={`
                  flex items-center gap-0.5 text-xs font-medium
                  ${isPositive ? 'text-signal-bullish' : 'text-signal-bearish'}
                `}>
                  {isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                  {formatChange(crypto.changePercent24h)}
                </span>
              </div>
            </div>
          </button>
        )
      })}
    </div>
  )
}
