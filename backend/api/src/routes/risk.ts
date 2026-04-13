import { Router, Request, Response, NextFunction } from 'express'
import { z } from 'zod'
import { query } from '../db/index.js'
import { cacheGet } from '../redis.js'

const router = Router()

// GET /api/risk/metrics
router.get('/metrics', async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Try cache first
    const cached = await cacheGet<unknown>(`risk:${req.user!.id}`)
    if (cached) {
      res.json({
        success: true,
        data: cached,
        meta: { cached: true },
      })
      return
    }
    
    // Calculate risk metrics from positions and balances
    const [positionsResult, balancesResult, ordersResult] = await Promise.all([
      query(
        'SELECT * FROM positions WHERE user_id = $1 AND size > 0',
        [req.user!.id]
      ),
      query(
        "SELECT SUM(total) as total_balance FROM balances WHERE user_id = $1 AND currency = 'USDT'",
        [req.user!.id]
      ),
      query(
        "SELECT COUNT(*) as count FROM orders WHERE user_id = $1 AND status IN ('pending', 'open')",
        [req.user!.id]
      ),
    ])
    
    const positions = positionsResult.rows
    const totalBalance = parseFloat(balancesResult.rows[0]?.total_balance) || 0
    const openOrdersCount = parseInt(ordersResult.rows[0]?.count) || 0
    
    // Calculate metrics
    let totalExposure = 0
    let unrealizedPnl = 0
    
    for (const pos of positions) {
      const positionValue = pos.size * pos.mark_price
      totalExposure += positionValue
      
      const pnlMultiplier = pos.side === 'long' ? 1 : -1
      unrealizedPnl += (pos.mark_price - pos.entry_price) * pos.size * pnlMultiplier
    }
    
    const portfolioValue = totalBalance + unrealizedPnl
    const exposurePercent = portfolioValue > 0 ? (totalExposure / portfolioValue) * 100 : 0
    
    // Determine risk level
    let riskLevel: 'low' | 'medium' | 'high' | 'critical' = 'low'
    if (exposurePercent > 80) riskLevel = 'critical'
    else if (exposurePercent > 60) riskLevel = 'high'
    else if (exposurePercent > 40) riskLevel = 'medium'
    
    const metrics = {
      user_id: req.user!.id,
      portfolio_value: portfolioValue,
      total_exposure: totalExposure,
      exposure_percent: exposurePercent,
      unrealized_pnl: unrealizedPnl,
      realized_pnl_today: 0, // TODO: Calculate from trades
      max_drawdown: 0, // TODO: Calculate from history
      current_drawdown: unrealizedPnl < 0 ? Math.abs(unrealizedPnl / portfolioValue) * 100 : 0,
      risk_level: riskLevel,
      margin_usage_percent: exposurePercent,
      available_margin: totalBalance - (totalExposure * 0.1), // Rough estimate
      positions_count: positions.length,
      open_orders_count: openOrdersCount,
      daily_loss_limit: portfolioValue * 0.05, // 5% daily loss limit
      daily_loss_used: 0, // TODO: Calculate
      updated_at: new Date().toISOString(),
    }
    
    res.json({
      success: true,
      data: metrics,
      meta: { cached: false },
    })
  } catch (error) {
    next(error)
  }
})

// GET /api/risk/settings
router.get('/settings', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await query(
      'SELECT * FROM risk_settings WHERE user_id = $1',
      [req.user!.id]
    )
    
    // Return defaults if no settings
    const settings = result.rows[0] || {
      max_position_size_percent: 10,
      max_total_exposure_percent: 50,
      max_daily_loss_percent: 5,
      max_leverage: 20,
      min_stop_loss_percent: 1,
      auto_close_on_limit: false,
      notifications_enabled: true,
    }
    
    res.json({
      success: true,
      data: settings,
    })
  } catch (error) {
    next(error)
  }
})

// PUT /api/risk/settings
router.put('/settings', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const settingsSchema = z.object({
      max_position_size_percent: z.number().min(1).max(100).optional(),
      max_total_exposure_percent: z.number().min(10).max(100).optional(),
      max_daily_loss_percent: z.number().min(1).max(50).optional(),
      max_leverage: z.number().min(1).max(125).optional(),
      min_stop_loss_percent: z.number().min(0.5).max(20).optional(),
      auto_close_on_limit: z.boolean().optional(),
      notifications_enabled: z.boolean().optional(),
    })
    
    const updates = settingsSchema.parse(req.body)
    
    // Upsert settings
    await query(
      `INSERT INTO risk_settings (user_id, ${Object.keys(updates).join(', ')}, updated_at)
       VALUES ($1, ${Object.keys(updates).map((_, i) => `$${i + 2}`).join(', ')}, NOW())
       ON CONFLICT (user_id) DO UPDATE SET
       ${Object.keys(updates).map((key, i) => `${key} = $${i + 2}`).join(', ')},
       updated_at = NOW()`,
      [req.user!.id, ...Object.values(updates)]
    )
    
    res.json({
      success: true,
      data: { message: 'Risk settings updated' },
    })
  } catch (error) {
    next(error)
  }
})

export default router
