'use client'

import { useState, useEffect, useCallback } from 'react'
import type { AIInsight, MicrostructureData } from '@/types/crypto'

const MOCK_INSIGHTS: Omit<AIInsight, 'id' | 'timestamp'>[] = [
  {
    title: 'Bitcoin Accumulation Phase Detected',
    summary: 'On-chain analysis shows significant accumulation by whale addresses over the past 72 hours, historically preceding upward price movements.',
    sentiment: 'bullish',
    confidence: 78,
    relatedSymbols: ['BTC'],
    source: 'On-chain Analysis',
  },
  {
    title: 'ETH Network Activity Surge',
    summary: 'Ethereum network transaction count and gas usage have increased by 35% this week, indicating growing ecosystem activity.',
    sentiment: 'bullish',
    confidence: 72,
    relatedSymbols: ['ETH'],
    source: 'Network Metrics',
  },
  {
    title: 'Market Correlation Warning',
    summary: 'Crypto market correlation with traditional equities has reached 0.85, suggesting increased macro sensitivity.',
    sentiment: 'neutral',
    confidence: 85,
    relatedSymbols: ['BTC', 'ETH', 'SOL'],
    source: 'Macro Analysis',
  },
  {
    title: 'Solana DeFi TVL Growing',
    summary: 'Total Value Locked in Solana DeFi protocols has increased by 15% this week, reaching new ATH levels.',
    sentiment: 'bullish',
    confidence: 68,
    relatedSymbols: ['SOL'],
    source: 'DeFi Analytics',
  },
  {
    title: 'Short-term Resistance Ahead',
    summary: 'Technical analysis indicates BTC approaching strong resistance zone at $70K with declining momentum.',
    sentiment: 'bearish',
    confidence: 65,
    relatedSymbols: ['BTC'],
    source: 'Technical Analysis',
  },
]

function generateMockMicrostructure(symbol: string): MicrostructureData {
  const volumeProfile = Array.from({ length: 20 }, (_, i) => ({
    price: 65000 + i * 500,
    volume: Math.random() * 10000000,
  }))

  return {
    symbol,
    bidAskSpread: 0.01 + Math.random() * 0.03,
    orderBookImbalance: (Math.random() - 0.5) * 2,
    tradeFlowImbalance: (Math.random() - 0.5) * 2,
    volumeProfile,
    largeOrdersDetected: Math.floor(Math.random() * 10),
    timestamp: new Date(),
  }
}

export function useAIInsights() {
  const [insights, setInsights] = useState<AIInsight[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const generateInsights = useCallback(() => {
    try {
      // Randomly select 3-4 insights
      const shuffled = [...MOCK_INSIGHTS].sort(() => Math.random() - 0.5)
      const selected = shuffled.slice(0, 3 + Math.floor(Math.random() * 2))
      
      const insightsWithMeta: AIInsight[] = selected.map((insight, index) => ({
        ...insight,
        id: `insight-${Date.now()}-${index}`,
        timestamp: new Date(Date.now() - Math.random() * 3600000 * 6), // Random time in last 6 hours
      }))
      
      setInsights(insightsWithMeta.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime()))
      setIsLoading(false)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch insights'))
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    generateInsights()
    const interval = setInterval(generateInsights, 60000) // Update every minute
    return () => clearInterval(interval)
  }, [generateInsights])

  return { insights, isLoading, error, refresh: generateInsights }
}

export function useMicrostructure(symbol: string = 'BTC') {
  const [data, setData] = useState<MicrostructureData | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const generateData = () => {
      setData(generateMockMicrostructure(symbol))
      setIsLoading(false)
    }

    generateData()
    const interval = setInterval(generateData, 5000)
    return () => clearInterval(interval)
  }, [symbol])

  return { data, isLoading }
}
