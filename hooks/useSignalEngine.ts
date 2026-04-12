'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import type { TradingSignal, RiskMetrics, SignalType, SignalStrength, RiskLevel } from '@/types/crypto'

const BASE_PRICES: Record<string, number> = {
  BTC: 67500,
  ETH: 3450,
  SOL: 175,
  XRP: 0.62,
  ADA: 0.58,
  DOGE: 0.14,
}

function generateMockSignal(symbol: string, price: number): TradingSignal {
  const types: SignalType[] = ['BUY', 'SELL', 'HOLD']
  const strengths: SignalStrength[] = ['STRONG', 'MODERATE', 'WEAK']
  const type = types[Math.floor(Math.random() * types.length)]
  const strength = strengths[Math.floor(Math.random() * strengths.length)]
  
  const reasons: Record<SignalType, string[]> = {
    BUY: [
      'RSI oversold with bullish divergence',
      'MACD crossover above signal line',
      'Price bounced off key support level',
      'Increasing volume on upward movement',
    ],
    SELL: [
      'RSI overbought with bearish divergence',
      'MACD crossover below signal line',
      'Price rejected at major resistance',
      'Decreasing volume on rally',
    ],
    HOLD: [
      'Consolidating within range',
      'Waiting for clear breakout direction',
      'Mixed signals from indicators',
      'Low volume, uncertain momentum',
    ],
  }

  const targetMultiplier = type === 'BUY' ? 1.05 : type === 'SELL' ? 0.95 : 1
  const stopMultiplier = type === 'BUY' ? 0.97 : type === 'SELL' ? 1.03 : 1
  
  return {
    id: `sig-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    symbol,
    type,
    strength,
    confidence: 60 + Math.random() * 35,
    entryPrice: price,
    targetPrice: price * targetMultiplier,
    stopLoss: price * stopMultiplier,
    riskRewardRatio: 2 + Math.random() * 2,
    reason: reasons[type][Math.floor(Math.random() * reasons[type].length)],
    timestamp: new Date(),
    indicators: {
      rsi: 30 + Math.random() * 40,
      macd: (Math.random() - 0.5) * 200,
      ema20: price * (0.98 + Math.random() * 0.04),
      ema50: price * (0.95 + Math.random() * 0.10),
      bollingerUpper: price * 1.02,
      bollingerLower: price * 0.98,
    },
  }
}

function generateMockRiskMetrics(): RiskMetrics {
  const riskScore = Math.random() * 100
  const levels: RiskLevel[] = ['LOW', 'MEDIUM', 'HIGH', 'EXTREME']
  const level = levels[Math.min(Math.floor(riskScore / 25), 3)]
  
  return {
    overallRisk: level,
    riskScore,
    volatilityIndex: Math.random() * 100,
    marketSentiment: (Math.random() - 0.5) * 200,
    liquidationRisk: Math.random() * 30,
    drawdownRisk: Math.random() * 50,
    correlationRisk: Math.random() * 60,
  }
}

export function useSignalEngine(symbols: string[] = ['BTC', 'ETH', 'SOL']) {
  const [signals, setSignals] = useState<TradingSignal[]>([])
  const [riskMetrics, setRiskMetrics] = useState<RiskMetrics | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  // Memoize symbols to prevent infinite re-renders from array reference changes
  const symbolsKey = symbols.join(',')
  const stableSymbols = useMemo(() => symbols, [symbolsKey])

  const generateSignals = useCallback(() => {
    try {
      const newSignals = stableSymbols.map(symbol => {
        const price = BASE_PRICES[symbol] || 100
        return generateMockSignal(symbol, price * (0.98 + Math.random() * 0.04))
      })
      setSignals(newSignals)
      setRiskMetrics(generateMockRiskMetrics())
      setIsLoading(false)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to generate signals'))
      setIsLoading(false)
    }
  }, [stableSymbols])

  useEffect(() => {
    generateSignals()
    const interval = setInterval(generateSignals, 15000) // Update every 15 seconds
    return () => clearInterval(interval)
  }, [generateSignals])

  return { signals, riskMetrics, isLoading, error, refresh: generateSignals }
}
