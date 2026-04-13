import { Router, Request, Response, NextFunction } from 'express'
import { z } from 'zod'
import { v4 as uuidv4 } from 'uuid'
import { Queue } from 'bullmq'
import { query, transaction } from '../db/index.js'
import { redis } from '../redis.js'
import { AppError } from '../middleware/error.js'
import { config } from '../config.js'

const router = Router()

// Order execution queue
const orderQueue = new Queue('order-execution', {
  connection: {
    url: config.redisUrl,
  },
})

// Validation schemas
const createOrderSchema = z.object({
  exchange_id: z.enum(['btcc', 'bitget']),
  symbol: z.string().min(1),
  side: z.enum(['buy', 'sell']),
  type: z.enum(['market', 'limit', 'stop', 'stop_limit']),
  amount: z.number().positive(),
  price: z.number().positive().optional(),
  stop_price: z.number().positive().optional(),
  time_in_force: z.enum(['GTC', 'IOC', 'FOK', 'GTD']).default('GTC'),
  reduce_only: z.boolean().default(false),
  post_only: z.boolean().default(false),
  leverage: z.number().min(1).max(125).optional(),
  margin_mode: z.enum(['cross', 'isolated']).optional(),
  signal_id: z.string().uuid().optional(),
})

// GET /api/orders
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { exchange_id, symbol, status, limit = 50, offset = 0 } = req.query
    
    let whereClause = 'WHERE user_id = $1'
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
    
    if (status) {
      whereClause += ` AND status = $${paramIndex++}`
      params.push(status)
    }
    
    const result = await query(
      `SELECT * FROM orders ${whereClause} 
       ORDER BY created_at DESC 
       LIMIT $${paramIndex++} OFFSET $${paramIndex}`,
      [...params, limit, offset]
    )
    
    const countResult = await query(
      `SELECT COUNT(*) as total FROM orders ${whereClause}`,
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

// GET /api/orders/open
router.get('/open', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { exchange_id } = req.query
    
    let whereClause = "WHERE user_id = $1 AND status IN ('pending', 'open', 'partially_filled')"
    const params: unknown[] = [req.user!.id]
    
    if (exchange_id) {
      whereClause += ' AND exchange_id = $2'
      params.push(exchange_id)
    }
    
    const result = await query(
      `SELECT * FROM orders ${whereClause} ORDER BY created_at DESC`,
      params
    )
    
    res.json({
      success: true,
      data: result.rows,
    })
  } catch (error) {
    next(error)
  }
})

// POST /api/orders
router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const orderData = createOrderSchema.parse(req.body)
    
    // Verify user has exchange account
    const accountResult = await query(
      'SELECT id FROM exchange_accounts WHERE user_id = $1 AND exchange_id = $2 AND is_active = true',
      [req.user!.id, orderData.exchange_id]
    )
    
    if (accountResult.rows.length === 0) {
      throw new AppError(400, 'NO_EXCHANGE_ACCOUNT', `No active ${orderData.exchange_id} account found`)
    }
    
    // Create order record
    const orderId = uuidv4()
    const clientOrderId = `crypto_${orderId.substring(0, 8)}`
    
    await transaction(async (client) => {
      await client.query(
        `INSERT INTO orders (
          id, user_id, exchange_id, symbol, side, type, status,
          price, amount, filled, remaining, stop_price,
          time_in_force, reduce_only, post_only, leverage, margin_mode,
          client_order_id, signal_id, created_at, updated_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, 'pending',
          $7, $8, 0, $8, $9,
          $10, $11, $12, $13, $14,
          $15, $16, NOW(), NOW()
        )`,
        [
          orderId,
          req.user!.id,
          orderData.exchange_id,
          orderData.symbol,
          orderData.side,
          orderData.type,
          orderData.price || null,
          orderData.amount,
          orderData.stop_price || null,
          orderData.time_in_force,
          orderData.reduce_only,
          orderData.post_only,
          orderData.leverage || null,
          orderData.margin_mode || null,
          clientOrderId,
          orderData.signal_id || null,
        ]
      )
    })
    
    // Queue order for execution
    await orderQueue.add('execute', {
      orderId,
      userId: req.user!.id,
      exchangeId: orderData.exchange_id,
    }, {
      priority: 1,
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 1000,
      },
    })
    
    // Get created order
    const result = await query('SELECT * FROM orders WHERE id = $1', [orderId])
    
    res.status(201).json({
      success: true,
      data: result.rows[0],
    })
  } catch (error) {
    next(error)
  }
})

// GET /api/orders/:id
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params
    
    const result = await query(
      'SELECT * FROM orders WHERE id = $1 AND user_id = $2',
      [id, req.user!.id]
    )
    
    if (result.rows.length === 0) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Order not found' },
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

// DELETE /api/orders/:id (cancel)
router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params
    
    // Get order
    const orderResult = await query(
      "SELECT * FROM orders WHERE id = $1 AND user_id = $2 AND status IN ('pending', 'open', 'partially_filled')",
      [id, req.user!.id]
    )
    
    if (orderResult.rows.length === 0) {
      throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found or cannot be cancelled')
    }
    
    const order = orderResult.rows[0]
    
    // Queue cancellation
    await orderQueue.add('cancel', {
      orderId: order.id,
      userId: req.user!.id,
      exchangeId: order.exchange_id,
      exchangeOrderId: order.exchange_order_id,
      symbol: order.symbol,
    }, {
      priority: 1,
    })
    
    // Update status to pending cancellation
    await query(
      "UPDATE orders SET status = 'cancelled', updated_at = NOW() WHERE id = $1",
      [id]
    )
    
    res.json({
      success: true,
      data: { message: 'Order cancellation requested' },
    })
  } catch (error) {
    next(error)
  }
})

export default router
