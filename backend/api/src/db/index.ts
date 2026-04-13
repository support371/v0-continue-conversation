import { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg'
import { config } from '../config.js'

// Create connection pool
export const db = new Pool({
  connectionString: config.databaseUrl,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
})

// Log pool errors
db.on('error', (err) => {
  console.error('Unexpected database pool error:', err)
})

// Query helper with automatic client management
export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<QueryResult<T>> {
  const start = Date.now()
  const result = await db.query<T>(text, params)
  const duration = Date.now() - start
  
  if (config.nodeEnv === 'development') {
    console.log('Executed query', { text: text.substring(0, 100), duration, rows: result.rowCount })
  }
  
  return result
}

// Transaction helper
export async function transaction<T>(
  callback: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await db.connect()
  
  try {
    await client.query('BEGIN')
    const result = await callback(client)
    await client.query('COMMIT')
    return result
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

// Parameterized query builder for safety
export function sql(strings: TemplateStringsArray, ...values: unknown[]): {
  text: string
  values: unknown[]
} {
  let text = ''
  const params: unknown[] = []
  
  strings.forEach((string, i) => {
    text += string
    if (i < values.length) {
      params.push(values[i])
      text += `$${params.length}`
    }
  })
  
  return { text, values: params }
}
