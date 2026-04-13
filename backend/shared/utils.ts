// ============================================================================
// SHARED UTILITIES - Used by API and Worker services
// ============================================================================

import crypto from 'crypto'
import { SYMBOL_MAP } from './constants'
import type { ExchangeId } from './types'

// Encryption/Decryption for API keys
export function encrypt(text: string, key: string): string {
  const iv = crypto.randomBytes(16)
  const cipher = crypto.createCipheriv('aes-256-gcm', Buffer.from(key, 'hex'), iv)
  let encrypted = cipher.update(text, 'utf8', 'hex')
  encrypted += cipher.final('hex')
  const authTag = cipher.getAuthTag()
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`
}

export function decrypt(encryptedText: string, key: string): string {
  const [ivHex, authTagHex, encrypted] = encryptedText.split(':')
  const iv = Buffer.from(ivHex, 'hex')
  const authTag = Buffer.from(authTagHex, 'hex')
  const decipher = crypto.createDecipheriv('aes-256-gcm', Buffer.from(key, 'hex'), iv)
  decipher.setAuthTag(authTag)
  let decrypted = decipher.update(encrypted, 'hex', 'utf8')
  decrypted += decipher.final('utf8')
  return decrypted
}

// Symbol normalization
export function normalizeSymbol(symbol: string, exchange: ExchangeId): string {
  const map = SYMBOL_MAP[exchange]
  return map?.[symbol] || symbol
}

export function toUnifiedSymbol(symbol: string): string {
  // Convert exchange-specific symbol to unified format
  // e.g., BTCUSDT -> BTC/USDT
  const match = symbol.match(/^([A-Z]+)(USDT|USD|BUSD)$/)
  if (match) {
    return `${match[1]}/${match[2]}`
  }
  return symbol
}

export function toExchangeSymbol(unifiedSymbol: string, exchange: ExchangeId): string {
  // Convert unified symbol to exchange-specific format
  if (exchange === 'bitget') {
    return unifiedSymbol.replace('/', '').replace(':USDT', '')
  }
  return unifiedSymbol
}

// Price formatting
export function formatPrice(price: number, precision: number = 2): string {
  return price.toLocaleString('en-US', {
    minimumFractionDigits: precision,
    maximumFractionDigits: precision,
  })
}

export function roundToTickSize(price: number, tickSize: number): number {
  return Math.round(price / tickSize) * tickSize
}

export function roundToLotSize(amount: number, lotSize: number): number {
  return Math.floor(amount / lotSize) * lotSize
}

// Percentage calculations
export function calculateChangePercent(current: number, previous: number): number {
  if (previous === 0) return 0
  return ((current - previous) / previous) * 100
}

export function calculatePnL(entryPrice: number, exitPrice: number, size: number, side: 'long' | 'short'): number {
  const priceDiff = exitPrice - entryPrice
  return side === 'long' ? priceDiff * size : -priceDiff * size
}

export function calculatePnLPercent(entryPrice: number, currentPrice: number, side: 'long' | 'short'): number {
  const diff = currentPrice - entryPrice
  const percent = (diff / entryPrice) * 100
  return side === 'long' ? percent : -percent
}

// Risk calculations
export function calculateLiquidationPrice(
  entryPrice: number,
  leverage: number,
  side: 'long' | 'short',
  maintenanceMarginRate: number = 0.005
): number {
  const direction = side === 'long' ? 1 : -1
  const liquidationDistance = (1 / leverage) - maintenanceMarginRate
  return entryPrice * (1 - direction * liquidationDistance)
}

export function calculatePositionSize(
  accountBalance: number,
  riskPercent: number,
  entryPrice: number,
  stopLossPrice: number
): number {
  const riskAmount = accountBalance * (riskPercent / 100)
  const stopLossDistance = Math.abs(entryPrice - stopLossPrice)
  return riskAmount / stopLossDistance
}

export function calculateRiskRewardRatio(
  entryPrice: number,
  stopLossPrice: number,
  takeProfitPrice: number
): number {
  const risk = Math.abs(entryPrice - stopLossPrice)
  const reward = Math.abs(takeProfitPrice - entryPrice)
  return risk > 0 ? reward / risk : 0
}

// Time utilities
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

export function getTimestamp(): number {
  return Date.now()
}

export function formatTimestamp(timestamp: number): string {
  return new Date(timestamp).toISOString()
}

export function parseTimeframe(timeframe: string): number {
  const unit = timeframe.slice(-1)
  const value = parseInt(timeframe.slice(0, -1), 10)
  
  switch (unit) {
    case 'm': return value * 60 * 1000
    case 'h': return value * 60 * 60 * 1000
    case 'd': return value * 24 * 60 * 60 * 1000
    case 'w': return value * 7 * 24 * 60 * 60 * 1000
    default: return value * 60 * 1000
  }
}

// Retry with exponential backoff
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 1000
): Promise<T> {
  let lastError: Error | undefined
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn()
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error))
      
      if (attempt < maxRetries - 1) {
        const delay = baseDelay * Math.pow(2, attempt)
        await sleep(delay)
      }
    }
  }
  
  throw lastError
}

// Generate unique IDs
export function generateId(prefix?: string): string {
  const timestamp = Date.now().toString(36)
  const random = crypto.randomBytes(8).toString('hex')
  return prefix ? `${prefix}_${timestamp}${random}` : `${timestamp}${random}`
}

export function generateClientOrderId(): string {
  return generateId('ord')
}

// Validation
export function isValidSymbol(symbol: string): boolean {
  return /^[A-Z]{2,10}(\/[A-Z]{3,5})?(:[A-Z]{3,5})?$/.test(symbol) ||
         /^[A-Z]{2,10}(USDT|USD|BUSD)$/.test(symbol)
}

export function isValidOrderSide(side: string): boolean {
  return ['buy', 'sell'].includes(side.toLowerCase())
}

export function isValidOrderType(type: string): boolean {
  return ['market', 'limit', 'stop', 'stop_limit'].includes(type.toLowerCase())
}

// Safe JSON parsing
export function safeJsonParse<T>(json: string, defaultValue: T): T {
  try {
    return JSON.parse(json) as T
  } catch {
    return defaultValue
  }
}

// Deep clone
export function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj))
}

// Omit keys from object
export function omit<T extends Record<string, unknown>, K extends keyof T>(
  obj: T,
  keys: K[]
): Omit<T, K> {
  const result = { ...obj }
  keys.forEach(key => delete result[key])
  return result
}

// Pick keys from object
export function pick<T extends Record<string, unknown>, K extends keyof T>(
  obj: T,
  keys: K[]
): Pick<T, K> {
  const result = {} as Pick<T, K>
  keys.forEach(key => {
    if (key in obj) {
      result[key] = obj[key]
    }
  })
  return result
}

// Batch array into chunks
export function chunk<T>(array: T[], size: number): T[][] {
  const chunks: T[][] = []
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size))
  }
  return chunks
}
