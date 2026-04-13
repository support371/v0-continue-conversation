import { Router, Request, Response, NextFunction } from 'express'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import { v4 as uuidv4 } from 'uuid'
import { config } from '../config.js'
import { query } from '../db/index.js'
import { AppError } from '../middleware/error.js'

const router = Router()

// Validation schemas
const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
})

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
})

// POST /api/auth/register
router.post('/register', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = registerSchema.parse(req.body)
    
    // Check if user exists
    const existing = await query(
      'SELECT id FROM users WHERE email = $1',
      [email.toLowerCase()]
    )
    
    if (existing.rows.length > 0) {
      throw new AppError(409, 'USER_EXISTS', 'User with this email already exists')
    }
    
    // Hash password
    const passwordHash = await bcrypt.hash(password, 12)
    
    // Create user
    const userId = uuidv4()
    await query(
      `INSERT INTO users (id, email, password_hash, created_at, updated_at)
       VALUES ($1, $2, $3, NOW(), NOW())`,
      [userId, email.toLowerCase(), passwordHash]
    )
    
    // Generate token
    const token = jwt.sign(
      { userId },
      config.jwtSecret,
      { expiresIn: config.jwtExpiresIn }
    )
    
    res.status(201).json({
      success: true,
      data: {
        user: { id: userId, email: email.toLowerCase() },
        token,
      },
    })
  } catch (error) {
    next(error)
  }
})

// POST /api/auth/login
router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = loginSchema.parse(req.body)
    
    // Find user
    const result = await query<{ id: string; email: string; password_hash: string }>(
      'SELECT id, email, password_hash FROM users WHERE email = $1',
      [email.toLowerCase()]
    )
    
    if (result.rows.length === 0) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password')
    }
    
    const user = result.rows[0]
    
    // Verify password
    const validPassword = await bcrypt.compare(password, user.password_hash)
    if (!validPassword) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password')
    }
    
    // Update last login
    await query(
      'UPDATE users SET last_login_at = NOW() WHERE id = $1',
      [user.id]
    )
    
    // Generate token
    const token = jwt.sign(
      { userId: user.id },
      config.jwtSecret,
      { expiresIn: config.jwtExpiresIn }
    )
    
    res.json({
      success: true,
      data: {
        user: { id: user.id, email: user.email },
        token,
      },
    })
  } catch (error) {
    next(error)
  }
})

// POST /api/auth/refresh
router.post('/refresh', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError(401, 'UNAUTHORIZED', 'No token provided')
    }
    
    const token = authHeader.substring(7)
    
    // Verify old token (allowing expired)
    const decoded = jwt.verify(token, config.jwtSecret, { ignoreExpiration: true }) as { userId: string }
    
    // Verify user still exists
    const result = await query<{ id: string; email: string }>(
      'SELECT id, email FROM users WHERE id = $1',
      [decoded.userId]
    )
    
    if (result.rows.length === 0) {
      throw new AppError(401, 'UNAUTHORIZED', 'User not found')
    }
    
    const user = result.rows[0]
    
    // Generate new token
    const newToken = jwt.sign(
      { userId: user.id },
      config.jwtSecret,
      { expiresIn: config.jwtExpiresIn }
    )
    
    res.json({
      success: true,
      data: {
        user: { id: user.id, email: user.email },
        token: newToken,
      },
    })
  } catch (error) {
    next(error)
  }
})

export default router
