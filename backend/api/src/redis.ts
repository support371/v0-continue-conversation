import Redis from 'ioredis'
import { config } from './config.js'

export const redis = new Redis(config.redisUrl, {
  maxRetriesPerRequest: 3,
  enableReadyCheck: true,
  retryStrategy(times) {
    const delay = Math.min(times * 50, 2000)
    return delay
  },
})

redis.on('connect', () => {
  console.log('Redis connected')
})

redis.on('error', (err) => {
  console.error('Redis error:', err)
})

redis.on('reconnecting', () => {
  console.log('Redis reconnecting...')
})

// Cache helpers
export async function cacheGet<T>(key: string): Promise<T | null> {
  const data = await redis.get(key)
  if (!data) return null
  
  try {
    return JSON.parse(data) as T
  } catch {
    return null
  }
}

export async function cacheSet(
  key: string,
  value: unknown,
  ttlSeconds: number = 60
): Promise<void> {
  await redis.setex(key, ttlSeconds, JSON.stringify(value))
}

export async function cacheDelete(key: string): Promise<void> {
  await redis.del(key)
}

export async function cacheClearPattern(pattern: string): Promise<void> {
  const keys = await redis.keys(pattern)
  if (keys.length > 0) {
    await redis.del(...keys)
  }
}

// Pub/Sub for real-time updates
export const pubClient = redis.duplicate()
export const subClient = redis.duplicate()

export async function publish(channel: string, data: unknown): Promise<void> {
  await pubClient.publish(channel, JSON.stringify(data))
}

export function subscribe(
  channel: string,
  callback: (data: unknown) => void
): void {
  subClient.subscribe(channel)
  subClient.on('message', (ch, message) => {
    if (ch === channel) {
      try {
        callback(JSON.parse(message))
      } catch (err) {
        console.error('Failed to parse pub/sub message:', err)
      }
    }
  })
}
