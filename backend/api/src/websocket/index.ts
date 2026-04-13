import { WebSocketServer, WebSocket } from 'ws'
import jwt from 'jsonwebtoken'
import { config } from '../config.js'
import { subClient } from '../redis.js'

interface AuthenticatedWebSocket extends WebSocket {
  userId?: string
  subscriptions: Set<string>
  isAlive: boolean
}

export function setupWebSocket(wss: WebSocketServer) {
  // Connection heartbeat
  const interval = setInterval(() => {
    wss.clients.forEach((ws) => {
      const client = ws as AuthenticatedWebSocket
      if (!client.isAlive) {
        client.terminate()
        return
      }
      client.isAlive = false
      client.ping()
    })
  }, 30000)

  wss.on('close', () => {
    clearInterval(interval)
  })

  wss.on('connection', (ws: WebSocket, req) => {
    const client = ws as AuthenticatedWebSocket
    client.subscriptions = new Set()
    client.isAlive = true

    client.on('pong', () => {
      client.isAlive = true
    })

    client.on('message', async (data) => {
      try {
        const message = JSON.parse(data.toString())
        await handleMessage(client, message)
      } catch (error) {
        client.send(JSON.stringify({
          type: 'error',
          data: { message: 'Invalid message format' },
        }))
      }
    })

    client.on('close', () => {
      // Clean up subscriptions
      client.subscriptions.clear()
    })

    // Send welcome message
    client.send(JSON.stringify({
      type: 'connected',
      data: { message: 'Connected to WebSocket server' },
      timestamp: Date.now(),
    }))
  })

  // Subscribe to Redis pub/sub channels
  setupRedisSubscriptions(wss)
}

async function handleMessage(client: AuthenticatedWebSocket, message: any) {
  const { type, data } = message

  switch (type) {
    case 'auth':
      await handleAuth(client, data.token)
      break

    case 'subscribe':
      handleSubscribe(client, data.channels)
      break

    case 'unsubscribe':
      handleUnsubscribe(client, data.channels)
      break

    case 'ping':
      client.send(JSON.stringify({ type: 'pong', timestamp: Date.now() }))
      break

    default:
      client.send(JSON.stringify({
        type: 'error',
        data: { message: `Unknown message type: ${type}` },
      }))
  }
}

async function handleAuth(client: AuthenticatedWebSocket, token: string) {
  try {
    const decoded = jwt.verify(token, config.jwtSecret) as { userId: string }
    client.userId = decoded.userId

    client.send(JSON.stringify({
      type: 'authenticated',
      data: { userId: decoded.userId },
      timestamp: Date.now(),
    }))
  } catch (error) {
    client.send(JSON.stringify({
      type: 'auth_error',
      data: { message: 'Invalid token' },
    }))
  }
}

function handleSubscribe(client: AuthenticatedWebSocket, channels: string[]) {
  const subscribed: string[] = []

  for (const channel of channels) {
    // Validate channel
    if (isValidChannel(channel)) {
      // Check auth for private channels
      if (isPrivateChannel(channel) && !client.userId) {
        continue
      }

      client.subscriptions.add(channel)
      subscribed.push(channel)
    }
  }

  client.send(JSON.stringify({
    type: 'subscribed',
    data: { channels: subscribed },
    timestamp: Date.now(),
  }))
}

function handleUnsubscribe(client: AuthenticatedWebSocket, channels: string[]) {
  for (const channel of channels) {
    client.subscriptions.delete(channel)
  }

  client.send(JSON.stringify({
    type: 'unsubscribed',
    data: { channels },
    timestamp: Date.now(),
  }))
}

function isValidChannel(channel: string): boolean {
  const validPatterns = [
    /^ticker:[A-Z]+$/,
    /^orderbook:[A-Z]+$/,
    /^trades:[A-Z]+$/,
    /^signals$/,
    /^orders$/,
    /^positions$/,
    /^balance$/,
  ]

  return validPatterns.some(pattern => pattern.test(channel))
}

function isPrivateChannel(channel: string): boolean {
  return ['orders', 'positions', 'balance'].includes(channel)
}

function setupRedisSubscriptions(wss: WebSocketServer) {
  // Subscribe to relevant Redis channels
  const channels = [
    'ticker:*',
    'signal:new',
    'order:update',
    'position:update',
    'balance:update',
  ]

  subClient.psubscribe(...channels)

  subClient.on('pmessage', (pattern, channel, message) => {
    try {
      const data = JSON.parse(message)
      broadcastToSubscribers(wss, channel, data)
    } catch (error) {
      console.error('Failed to parse Redis message:', error)
    }
  })
}

function broadcastToSubscribers(wss: WebSocketServer, channel: string, data: any) {
  // Map Redis channel to WebSocket channel
  const wsChannel = mapRedisToWsChannel(channel)

  wss.clients.forEach((ws) => {
    const client = ws as AuthenticatedWebSocket

    if (client.readyState !== WebSocket.OPEN) return

    // Check if client is subscribed
    if (!client.subscriptions.has(wsChannel)) return

    // Check auth for private channels
    if (isPrivateChannel(wsChannel)) {
      if (!client.userId || data.userId !== client.userId) return
    }

    client.send(JSON.stringify({
      type: 'update',
      channel: wsChannel,
      data,
      timestamp: Date.now(),
    }))
  })
}

function mapRedisToWsChannel(redisChannel: string): string {
  if (redisChannel.startsWith('ticker:')) {
    return redisChannel
  }
  if (redisChannel === 'signal:new') return 'signals'
  if (redisChannel === 'order:update') return 'orders'
  if (redisChannel === 'position:update') return 'positions'
  if (redisChannel === 'balance:update') return 'balance'
  return redisChannel
}
