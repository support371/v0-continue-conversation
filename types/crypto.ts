export type SignalType = 'BUY' | 'SELL' | 'HOLD'
export type SignalStrength = 'STRONG' | 'MODERATE' | 'WEAK'
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'EXTREME'

export interface CryptoPrice {
  symbol: string
  name: string
  price: number
  change24h: number
  changePercent24h: number
  high24h: number
  low24h: number
  volume24h: number
  marketCap: number
  lastUpdated: Date
}

export interface PriceCandle {
  timestamp: Date
  open: number
  high: number
  low: number
  close: number
  volume: number
}

export interface TradingSignal {
  id: string
  symbol: string
  type: SignalType
  strength: SignalStrength
  confidence: number
  entryPrice: number
  targetPrice: number
  stopLoss: number
  riskRewardRatio: number
  reason: string
  timestamp: Date
  indicators: {
    rsi: number
    macd: number
    ema20: number
    ema50: number
    bollingerUpper: number
    bollingerLower: number
  }
}

export interface RiskMetrics {
  overallRisk: RiskLevel
  riskScore: number // 0-100
  volatilityIndex: number
  marketSentiment: number // -100 to 100
  liquidationRisk: number
  drawdownRisk: number
  correlationRisk: number
}

export interface AIInsight {
  id: string
  title: string
  summary: string
  sentiment: 'bullish' | 'bearish' | 'neutral'
  confidence: number
  relatedSymbols: string[]
  timestamp: Date
  source: string
}

export interface MicrostructureData {
  symbol: string
  bidAskSpread: number
  orderBookImbalance: number // -1 to 1
  tradeFlowImbalance: number // -1 to 1
  volumeProfile: {
    price: number
    volume: number
  }[]
  largeOrdersDetected: number
  timestamp: Date
}

export interface UserSettings {
  id: string
  userId: string
  riskTolerance: 'conservative' | 'moderate' | 'aggressive'
  notificationsEnabled: boolean
  emailAlerts: boolean
  selectedSymbols: string[]
  signalThreshold: number
  darkMode: boolean
  createdAt: Date
  updatedAt: Date
}

export interface Profile {
  id: string
  displayName: string | null
  avatarUrl: string | null
  createdAt: Date
  updatedAt: Date
}
