import { Router, Request, Response, NextFunction } from 'express'
import bcrypt from 'bcrypt'
import { z } from 'zod'
import { query } from '../db/index.js'
import { AppError } from '../middleware/error.js'

const router = Router()

// GET /api/users/me
router.get('/me', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await query<{
      id: string
      email: string
      created_at: Date
      last_login_at: Date | null
    }>(
      'SELECT id, email, created_at, last_login_at FROM users WHERE id = $1',
      [req.user!.id]
    )
    
    if (result.rows.length === 0) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User not found')
    }
    
    res.json({
      success: true,
      data: result.rows[0],
    })
  } catch (error) {
    next(error)
  }
})

// PUT /api/users/me
router.put('/me', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const updateSchema = z.object({
      email: z.string().email().optional(),
      currentPassword: z.string().optional(),
      newPassword: z.string().min(8).optional(),
    }).refine(data => {
      // If changing password, both fields required
      if (data.newPassword && !data.currentPassword) {
        return false
      }
      return true
    }, { message: 'Current password required to change password' })
    
    const updates = updateSchema.parse(req.body)
    
    // If changing password, verify current password
    if (updates.newPassword && updates.currentPassword) {
      const result = await query<{ password_hash: string }>(
        'SELECT password_hash FROM users WHERE id = $1',
        [req.user!.id]
      )
      
      const valid = await bcrypt.compare(updates.currentPassword, result.rows[0].password_hash)
      if (!valid) {
        throw new AppError(401, 'INVALID_PASSWORD', 'Current password is incorrect')
      }
    }
    
    // Build update query
    const sets: string[] = ['updated_at = NOW()']
    const values: unknown[] = []
    let paramIndex = 1
    
    if (updates.email) {
      sets.push(`email = $${paramIndex++}`)
      values.push(updates.email.toLowerCase())
    }
    
    if (updates.newPassword) {
      const hash = await bcrypt.hash(updates.newPassword, 12)
      sets.push(`password_hash = $${paramIndex++}`)
      values.push(hash)
    }
    
    values.push(req.user!.id)
    
    await query(
      `UPDATE users SET ${sets.join(', ')} WHERE id = $${paramIndex}`,
      values
    )
    
    res.json({
      success: true,
      data: { message: 'Profile updated successfully' },
    })
  } catch (error) {
    next(error)
  }
})

// DELETE /api/users/me
router.delete('/me', async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Soft delete - just mark as deleted
    await query(
      'UPDATE users SET deleted_at = NOW() WHERE id = $1',
      [req.user!.id]
    )
    
    res.json({
      success: true,
      data: { message: 'Account deleted successfully' },
    })
  } catch (error) {
    next(error)
  }
})

export default router
