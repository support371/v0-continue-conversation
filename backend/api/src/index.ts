import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import compression from 'compression'
import morgan from 'morgan'
import rateLimit from 'express-rate-limit'
import { createServer } from 'http'
import { WebSocketServer } from 'ws'

import { config } from './config.js'
import { db } from './db/index.js'
import { redis } from './redis.js'
import { errorHandler, notFoundHandler } from './middleware/error.js'
import { authMiddleware } from './middleware/auth.js'
import { requestLogger } from './middleware/logger.js'

// Routes
import authRoutes from './routes/auth.js'
import userRoutes from './routes/users.js'
import priceRoutes from './routes/prices.js'
import signalRoutes from './routes/signals.js'
import orderRoutes from './routes/orders.js'
import positionRoutes from './routes/positions.js'
import exchangeRoutes from './routes/exchanges.js'
import riskRoutes from './routes/risk.js'

// WebSocket handler
import { setupWebSocket } from './websocket/index.js'

const app = express()
const server = createServer(app)

// Trust proxy for Railway
app.set('trust proxy', 1)

// Security middleware
app.use(helmet())
app.use(cors({
  origin: config.corsOrigins,
  credentials: true,
}))

// Rate limiting
const limiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100, // 100 requests per minute
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many requests, please try again later.' } },
})
app.use(limiter)

// Body parsing
app.use(express.json({ limit: '10kb' }))
app.use(express.urlencoded({ extended: true, limit: '10kb' }))

// Compression
app.use(compression())

// Logging
app.use(morgan('combined'))
app.use(requestLogger)

// Health check
app.get('/health', async (req, res) => {
  try {
    // Check DB connection
    await db.query('SELECT 1')
    
    // Check Redis connection
    const redisPing = await redis.ping()
    
    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      services: {
        database: 'connected',
        redis: redisPing === 'PONG' ? 'connected' : 'disconnected',
      },
    })
  } catch (error) {
    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

// API routes
app.use('/api/auth', authRoutes)
app.use('/api/users', authMiddleware, userRoutes)
app.use('/api/prices', priceRoutes) // Public
app.use('/api/signals', authMiddleware, signalRoutes)
app.use('/api/orders', authMiddleware, orderRoutes)
app.use('/api/positions', authMiddleware, positionRoutes)
app.use('/api/exchanges', authMiddleware, exchangeRoutes)
app.use('/api/risk', authMiddleware, riskRoutes)

// Error handlers
app.use(notFoundHandler)
app.use(errorHandler)

// WebSocket setup
const wss = new WebSocketServer({ server, path: '/ws' })
setupWebSocket(wss)

// Graceful shutdown
const shutdown = async () => {
  console.log('Shutting down gracefully...')
  
  server.close(() => {
    console.log('HTTP server closed')
  })
  
  await redis.quit()
  console.log('Redis connection closed')
  
  await db.end()
  console.log('Database connection closed')
  
  process.exit(0)
}

process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)

// Start server
server.listen(config.port, () => {
  console.log(`API server running on port ${config.port}`)
  console.log(`Environment: ${config.nodeEnv}`)
  console.log(`WebSocket server running on /ws`)
})

export { app, server }
