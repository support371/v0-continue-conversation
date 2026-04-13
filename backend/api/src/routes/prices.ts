import { Router, Request, Response, NextFunction } from 'express'
import { cacheGet, cacheSet } from '../redis.js'

const router = Router()

// Cache TTL in seconds
const PRICE_CACHE_TTL = 5

// GET /api/prices
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const symbols = (req.query.symbols as string)?.split(',') || ['BTC', 'ETH', 'SOL', 'XRP', 'ADA', 'DOGE']
    
    // Try to get from cache
    const cacheKey = `prices:${symbols.sort().join(',')}`
    const cached = await cacheGet<Record<string, unknown>[]>(cacheKey)
    
    if (cached) {
      res.json({
        success: true,
        data: cached,
        meta: { cached: true },
      })
      return
    }
    
    // Fetch from Redis price cache (updated by worker)
    const prices = await Promise.all(
      symbols.map(async (symbol) => {
        const priceData = await cacheGet<{
          symbol: string
          price: number
          change24h: number
          high24h: number
          low24h: number
          volume24h: number
          timestamp: number
        }>(`ticker:${symbol}`)
        
        if (priceData) {
          return priceData
        }
        
        // Return placeholder if not cached
        return {
          symbol,
          price: 0,
          change24h: 0,
          high24h: 0,
          low24h: 0,
          volume24h: 0,
          timestamp: Date.now(),
        }
      })
    )
    
    // Cache the result
    await cacheSet(cacheKey, prices, PRICE_CACHE_TTL)
    
    res.json({
      success: true,
      data: prices,
      meta: { cached: false },
    })
  } catch (error) {
    next(error)
  }
})

// GET /api/prices/:symbol
router.get('/:symbol', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { symbol } = req.params
    
    // Get from Redis cache
    const priceData = await cacheGet<{
      symbol: string
      price: number
      change24h: number
      high24h: number
      low24h: number
      volume24h: number
      timestamp: number
    }>(`ticker:${symbol.toUpperCase()}`)
    
    if (!priceData) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: `Price data not found for ${symbol}` },
      })
      return
    }
    
    res.json({
      success: true,
      data: priceData,
    })
  } catch (error) {
    next(error)
  }
})

// GET /api/prices/:symbol/history
router.get('/:symbol/history', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { symbol } = req.params
    const timeframe = (req.query.timeframe as string) || '1h'
    const limit = Math.min(parseInt(req.query.limit as string) || 100, 500)
    
    // Get OHLCV history from cache
    const cacheKey = `ohlcv:${symbol.toUpperCase()}:${timeframe}`
    const history = await cacheGet<unknown[]>(cacheKey)
    
    if (!history) {
      res.json({
        success: true,
        data: [],
        meta: { symbol, timeframe, message: 'No historical data available yet' },
      })
      return
    }
    
    res.json({
      success: true,
      data: history.slice(-limit),
      meta: { symbol, timeframe, count: Math.min(history.length, limit) },
    })
  } catch (error) {
    next(error)
  }
})

export default router
