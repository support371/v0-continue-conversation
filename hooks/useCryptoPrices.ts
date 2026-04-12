'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import type { CryptoPrice, PriceCandle } from '@/types/crypto'

// Simulated price data generator
function generateMockPrice(symbol: string, baseName: string, basePrice: number): CryptoPrice {
  const volatility = 0.02
  const change = (Math.random() - 0.5) * volatility * basePrice
  const changePercent = (change / basePrice) * 100
  
  return {
    symbol,
    name: baseName,
    price: basePrice + change,
    change24h: change * 24,
    changePercent24h: changePercent * (Math.random() > 0.5 ? 1 : -1) * Math.random() * 10,
    high24h: basePrice * 1.05,
    low24h: basePrice * 0.95,
    volume24h: Math.random() * 50000000000,
    marketCap: basePrice * (symbol === 'BTC' ? 19500000 : symbol === 'ETH' ? 120000000 : 1000000000),
    lastUpdated: new Date(),
  }
}

function generateMockCandles(count: number = 100): PriceCandle[] {
  const candles: PriceCandle[] = []
  let price = 65000 + Math.random() * 5000
  const now = new Date()
  
  for (let i = count - 1; i >= 0; i--) {
    const volatility = 0.02
    const open = price
    const change = (Math.random() - 0.5) * volatility * price
    const close = open + change
    const high = Math.max(open, close) * (1 + Math.random() * 0.01)
    const low = Math.min(open, close) * (1 - Math.random() * 0.01)
    
    candles.push({
      timestamp: new Date(now.getTime() - i * 3600000), // 1 hour intervals
      open,
      high,
      low,
      close,
      volume: Math.random() * 1000000000,
    })
    
    price = close
  }
  
  return candles
}

const BASE_PRICES: Record<string, { name: string; price: number }> = {
  BTC: { name: 'Bitcoin', price: 67500 },
  ETH: { name: 'Ethereum', price: 3450 },
  SOL: { name: 'Solana', price: 175 },
  XRP: { name: 'Ripple', price: 0.62 },
  ADA: { name: 'Cardano', price: 0.58 },
  DOGE: { name: 'Dogecoin', price: 0.14 },
}

export function useCryptoPrices(symbols: string[] = ['BTC', 'ETH', 'SOL']) {
  const [prices, setPrices] = useState<CryptoPrice[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  
  // Memoize symbols to prevent infinite re-renders from array reference changes
  const symbolsKey = symbols.join(',')
  const stableSymbols = useMemo(() => symbols, [symbolsKey])

  const fetchPrices = useCallback(() => {
    try {
      const mockPrices = stableSymbols.map(symbol => {
        const base = BASE_PRICES[symbol] || { name: symbol, price: 100 }
        return generateMockPrice(symbol, base.name, base.price)
      })
      setPrices(mockPrices)
      setIsLoading(false)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch prices'))
      setIsLoading(false)
    }
  }, [stableSymbols])

  useEffect(() => {
    fetchPrices()
    const interval = setInterval(fetchPrices, 3000) // Update every 3 seconds
    return () => clearInterval(interval)
  }, [fetchPrices])

  return { prices, isLoading, error, refetch: fetchPrices }
}

export function usePriceHistory(symbol: string = 'BTC') {
  const [candles, setCandles] = useState<PriceCandle[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Generate initial candles
    const initialCandles = generateMockCandles(100)
    setCandles(initialCandles)
    setIsLoading(false)

    // Add new candles periodically
    const interval = setInterval(() => {
      setCandles(prev => {
        const lastCandle = prev[prev.length - 1]
        if (!lastCandle) return prev
        
        const newCandle = generateMockCandles(1)[0]
        newCandle.open = lastCandle.close
        newCandle.timestamp = new Date()
        
        return [...prev.slice(1), newCandle]
      })
    }, 5000)

    return () => clearInterval(interval)
  }, [symbol])

  return { candles, isLoading }
}
