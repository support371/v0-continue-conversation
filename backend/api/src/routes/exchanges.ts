import { Router, Request, Response, NextFunction } from 'express'
import { z } from 'zod'
import { v4 as uuidv4 } from 'uuid'
import crypto from 'crypto'
import { query, transaction } from '../db/index.js'
import { AppError } from '../middleware/error.js'
import { config } from '../config.js'

const router = Router()

// Encryption helpers
function encrypt(text: string): string {
  const iv = crypto.randomBytes(16)
  const cipher = crypto.createCipheriv('aes-256-gcm', Buffer.from(config.encryptionKey, 'hex'), iv)
  let encrypted = cipher.update(text, 'utf8', 'hex')
  encrypted += cipher.final('hex')
  const authTag = cipher.getAuthTag()
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`
}

// Validation schema
const addAccountSchema = z.object({
  exchange_id: z.enum(['btcc', 'bitget']),
  api_key: z.string().min(10),
  api_secret: z.string().min(10),
  passphrase: z.string().optional(),
  is_testnet: z.boolean().default(true),
  label: z.string().max(50).optional(),
})

// GET /api/exchanges/accounts
router.get('/accounts', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await query(
      `SELECT id, exchange_id, is_testnet, is_active, label, created_at, updated_at
       FROM exchange_accounts
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [req.user!.id]
    )
    
    res.json({
      success: true,
      data: result.rows,
    })
  } catch (error) {
    next(error)
  }
})

// POST /api/exchanges/accounts
router.post('/accounts', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const accountData = addAccountSchema.parse(req.body)
    
    // Check for existing account with same exchange
    const existing = await query(
      'SELECT id FROM exchange_accounts WHERE user_id = $1 AND exchange_id = $2 AND is_testnet = $3',
      [req.user!.id, accountData.exchange_id, accountData.is_testnet]
    )
    
    if (existing.rows.length > 0) {
      throw new AppError(409, 'ACCOUNT_EXISTS', 
        `You already have a ${accountData.is_testnet ? 'testnet' : 'mainnet'} account for ${accountData.exchange_id}`)
    }
    
    // Encrypt credentials
    const encryptedApiKey = encrypt(accountData.api_key)
    const encryptedApiSecret = encrypt(accountData.api_secret)
    const encryptedPassphrase = accountData.passphrase ? encrypt(accountData.passphrase) : null
    
    // Create account
    const accountId = uuidv4()
    
    await transaction(async (client) => {
      await client.query(
        `INSERT INTO exchange_accounts (
          id, user_id, exchange_id, api_key_encrypted, api_secret_encrypted,
          passphrase_encrypted, is_testnet, is_active, label, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, true, $8, NOW(), NOW())`,
        [
          accountId,
          req.user!.id,
          accountData.exchange_id,
          encryptedApiKey,
          encryptedApiSecret,
          encryptedPassphrase,
          accountData.is_testnet,
          accountData.label || `${accountData.exchange_id} ${accountData.is_testnet ? 'testnet' : 'mainnet'}`,
        ]
      )
    })
    
    res.status(201).json({
      success: true,
      data: {
        id: accountId,
        exchange_id: accountData.exchange_id,
        is_testnet: accountData.is_testnet,
        is_active: true,
        label: accountData.label,
      },
    })
  } catch (error) {
    next(error)
  }
})

// PUT /api/exchanges/accounts/:id
router.put('/accounts/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params
    const updateSchema = z.object({
      api_key: z.string().min(10).optional(),
      api_secret: z.string().min(10).optional(),
      passphrase: z.string().optional(),
      is_active: z.boolean().optional(),
      label: z.string().max(50).optional(),
    })
    
    const updates = updateSchema.parse(req.body)
    
    // Verify ownership
    const existing = await query(
      'SELECT id FROM exchange_accounts WHERE id = $1 AND user_id = $2',
      [id, req.user!.id]
    )
    
    if (existing.rows.length === 0) {
      throw new AppError(404, 'ACCOUNT_NOT_FOUND', 'Exchange account not found')
    }
    
    // Build update
    const sets: string[] = ['updated_at = NOW()']
    const values: unknown[] = []
    let paramIndex = 1
    
    if (updates.api_key) {
      sets.push(`api_key_encrypted = $${paramIndex++}`)
      values.push(encrypt(updates.api_key))
    }
    
    if (updates.api_secret) {
      sets.push(`api_secret_encrypted = $${paramIndex++}`)
      values.push(encrypt(updates.api_secret))
    }
    
    if (updates.passphrase !== undefined) {
      sets.push(`passphrase_encrypted = $${paramIndex++}`)
      values.push(updates.passphrase ? encrypt(updates.passphrase) : null)
    }
    
    if (updates.is_active !== undefined) {
      sets.push(`is_active = $${paramIndex++}`)
      values.push(updates.is_active)
    }
    
    if (updates.label) {
      sets.push(`label = $${paramIndex++}`)
      values.push(updates.label)
    }
    
    values.push(id)
    
    await query(
      `UPDATE exchange_accounts SET ${sets.join(', ')} WHERE id = $${paramIndex}`,
      values
    )
    
    res.json({
      success: true,
      data: { message: 'Exchange account updated' },
    })
  } catch (error) {
    next(error)
  }
})

// DELETE /api/exchanges/accounts/:id
router.delete('/accounts/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params
    
    // Verify ownership
    const existing = await query(
      'SELECT id FROM exchange_accounts WHERE id = $1 AND user_id = $2',
      [id, req.user!.id]
    )
    
    if (existing.rows.length === 0) {
      throw new AppError(404, 'ACCOUNT_NOT_FOUND', 'Exchange account not found')
    }
    
    // Soft delete
    await query(
      'UPDATE exchange_accounts SET is_active = false, deleted_at = NOW() WHERE id = $1',
      [id]
    )
    
    res.json({
      success: true,
      data: { message: 'Exchange account removed' },
    })
  } catch (error) {
    next(error)
  }
})

// GET /api/exchanges/balances
router.get('/balances', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { exchange_id } = req.query
    
    let whereClause = 'WHERE user_id = $1'
    const params: unknown[] = [req.user!.id]
    
    if (exchange_id) {
      whereClause += ' AND exchange_id = $2'
      params.push(exchange_id)
    }
    
    const result = await query(
      `SELECT * FROM balances ${whereClause} ORDER BY total DESC`,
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

export default router
