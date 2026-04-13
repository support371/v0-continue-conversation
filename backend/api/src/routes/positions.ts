import { Router, Request, Response, NextFunction } from 'express'
import { z } from 'zod'
import { Queue } from 'bullmq'
import { query } from '../db/index.js'
import { cacheGet } from '../redis.js'
import { AppError } from '../middleware/error.js'
import { config } from '../config.js'

const router = Router()

// Order queue for position operations
const orderQueue = new Queue('order-execution', {
  connection: { url: config.redisUrl },
})

// GET /api/positions
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { exchange_id, symbol } = req.query
    
    let whereClause = 'WHERE user_id = $1 AND size > 0'
    const params: unknown[] = [req.user!.id]
    let paramIndex = 2
    
    if (exchange_id) {
      whereClause += ` AND exchange_id = $${paramIndex++}`
      params.push(exchange_id)
    }
    
    if (symbol) {
      whereClause += ` AND symbol = $${paramIndex++}`
      params.push(symbol)
    }
    
    const result = await query(
      `SELECT * FROM positions ${whereClause} ORDER BY created_at DESC`,
      params
    )
    
    // Enrich with current prices
    const positions = await Promise.all(
      result.rows.map(async (position) => {
        const ticker = await cacheGet<{ price: number }>(`ticker:${position.symbol.replace('/USDT:USDT', '')}`)
        const markPrice = ticker?.price || position.mark_price
        
        const pnlMultiplier = position.side === 'long' ? 1 : -1
        const unrealizedPnl = (markPrice - position.entry_price) * position.size * pnlMultiplier
        const unrealizedPnlPercent = ((markPrice - position.entry_price) / position.entry_price) * 100 * pnlMultiplier
        
        return {
          ...position,
          mark_price: markPrice,
          unrealized_pnl: unrealizedPnl,
          unrealized_pnl_percent: unrealizedPnlPercent,
        }
      })
    )
    
    res.json({
      success: true,
      data: positions,
    })
  } catch (error) {
    next(error)
  }
})

// GET /api/positions/:id
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params
    
    const result = await query(
      'SELECT * FROM positions WHERE id = $1 AND user_id = $2',
      [id, req.user!.id]
    )
    
    if (result.rows.length === 0) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Position not found' },
      })
      return
    }
    
    res.json({
      success: true,
      data: result.rows[0],
    })
  } catch (error) {
    next(error)
  }
})

// POST /api/positions/:id/close
router.post('/:id/close', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params
    const closeSchema = z.object({
      percent: z.number().min(1).max(100).default(100),
    })
    
    const { percent } = closeSchema.parse(req.body)
    
    // Get position
    const posResult = await query(
      'SELECT * FROM positions WHERE id = $1 AND user_id = $2 AND size > 0',
      [id, req.user!.id]
    )
    
    if (posResult.rows.length === 0) {
      throw new AppError(404, 'POSITION_NOT_FOUND', 'Position not found or already closed')
    }
    
    const position = posResult.rows[0]
    const closeSize = position.size * (percent / 100)
    
    // Queue close order
    await orderQueue.add('execute', {
      userId: req.user!.id,
      exchangeId: position.exchange_id,
      type: 'close_position',
      data: {
        positionId: position.id,
        symbol: position.symbol,
        side: position.side === 'long' ? 'sell' : 'buy',
        size: closeSize,
        reduceOnly: true,
      },
    }, {
      priority: 1,
    })
    
    res.json({
      success: true,
      data: { 
        message: `Position close order queued for ${percent}% of position`,
        closeSize,
      },
    })
  } catch (error) {
    next(error)
  }
})

// PUT /api/positions/:id/leverage
router.put('/:id/leverage', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params
    const leverageSchema = z.object({
      leverage: z.number().min(1).max(125),
    })
    
    const { leverage } = leverageSchema.parse(req.body)
    
    // Get position
    const posResult = await query(
      'SELECT * FROM positions WHERE id = $1 AND user_id = $2',
      [id, req.user!.id]
    )
    
    if (posResult.rows.length === 0) {
      throw new AppError(404, 'POSITION_NOT_FOUND', 'Position not found')
    }
    
    const position = posResult.rows[0]
    
    // Queue leverage update
    await orderQueue.add('update_leverage', {
      userId: req.user!.id,
      exchangeId: position.exchange_id,
      symbol: position.symbol,
      leverage,
    })
    
    // Update local record
    await query(
      'UPDATE positions SET leverage = $1, updated_at = NOW() WHERE id = $2',
      [leverage, id]
    )
    
    res.json({
      success: true,
      data: { message: `Leverage updated to ${leverage}x` },
    })
  } catch (error) {
    next(error)
  }
})

// PUT /api/positions/:id/margin-mode
router.put('/:id/margin-mode', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params
    const marginSchema = z.object({
      mode: z.enum(['cross', 'isolated']),
    })
    
    const { mode } = marginSchema.parse(req.body)
    
    // Get position
    const posResult = await query(
      'SELECT * FROM positions WHERE id = $1 AND user_id = $2',
      [id, req.user!.id]
    )
    
    if (posResult.rows.length === 0) {
      throw new AppError(404, 'POSITION_NOT_FOUND', 'Position not found')
    }
    
    const position = posResult.rows[0]
    
    // Queue margin mode update
    await orderQueue.add('update_margin_mode', {
      userId: req.user!.id,
      exchangeId: position.exchange_id,
      symbol: position.symbol,
      mode,
    })
    
    res.json({
      success: true,
      data: { message: `Margin mode update to ${mode} queued` },
    })
  } catch (error) {
    next(error)
  }
})

export default router
