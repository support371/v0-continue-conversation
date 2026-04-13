import { Router, Request, Response, NextFunction } from 'express'
import { query } from '../db/index.js'
import { cacheGet } from '../redis.js'

const router = Router()

// GET /api/signals
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { symbol, type, strength, limit = 50, offset = 0 } = req.query
    
    let whereClause = 'WHERE (user_id = $1 OR user_id IS NULL)'
    const params: unknown[] = [req.user!.id]
    let paramIndex = 2
    
    if (symbol) {
      whereClause += ` AND symbol = $${paramIndex++}`
      params.push(symbol)
    }
    
    if (type) {
      whereClause += ` AND type = $${paramIndex++}`
      params.push(type)
    }
    
    if (strength) {
      whereClause += ` AND strength = $${paramIndex++}`
      params.push(strength)
    }
    
    // Only show non-expired signals
    whereClause += ` AND (expires_at IS NULL OR expires_at > NOW())`
    
    const result = await query(
      `SELECT id, symbol, exchange_id, type, strength, confidence, 
              entry_price, stop_loss, take_profit, risk_reward_ratio,
              indicators, reasoning, expires_at, created_at
       FROM signals 
       ${whereClause}
       ORDER BY created_at DESC
       LIMIT $${paramIndex++} OFFSET $${paramIndex}`,
      [...params, limit, offset]
    )
    
    // Get total count
    const countResult = await query(
      `SELECT COUNT(*) as total FROM signals ${whereClause}`,
      params
    )
    
    res.json({
      success: true,
      data: result.rows,
      pagination: {
        total: parseInt(countResult.rows[0].total),
        limit: Number(limit),
        offset: Number(offset),
      },
    })
  } catch (error) {
    next(error)
  }
})

// GET /api/signals/latest
router.get('/latest', async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Get latest signals from cache (updated by worker)
    const latestSignals = await cacheGet<unknown[]>('signals:latest')
    
    if (latestSignals) {
      res.json({
        success: true,
        data: latestSignals,
        meta: { cached: true },
      })
      return
    }
    
    // Fallback to database
    const result = await query(
      `SELECT id, symbol, exchange_id, type, strength, confidence, 
              entry_price, stop_loss, take_profit, risk_reward_ratio,
              indicators, reasoning, expires_at, created_at
       FROM signals 
       WHERE (expires_at IS NULL OR expires_at > NOW())
       ORDER BY created_at DESC
       LIMIT 10`
    )
    
    res.json({
      success: true,
      data: result.rows,
      meta: { cached: false },
    })
  } catch (error) {
    next(error)
  }
})

// GET /api/signals/:id
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params
    
    const result = await query(
      `SELECT id, symbol, exchange_id, type, strength, confidence, 
              entry_price, stop_loss, take_profit, risk_reward_ratio,
              indicators, reasoning, expires_at, created_at
       FROM signals 
       WHERE id = $1 AND (user_id = $2 OR user_id IS NULL)`,
      [id, req.user!.id]
    )
    
    if (result.rows.length === 0) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Signal not found' },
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

export default router
