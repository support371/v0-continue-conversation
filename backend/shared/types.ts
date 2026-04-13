// ============================================================================
// SHARED TYPES - Used by API, Worker, and Frontend
// ============================================================================

// Exchange Types
export type ExchangeId = 'btcc' | 'bitget'
export type OrderSide = 'buy' | 'sell'
export type OrderType = 'market' | 'limit' | 'stop' | 'stop_limit'
export type OrderStatus = 'pending' | 'open' | 'filled' | 'partially_filled' | 'cancelled' | 'rejected' | 'expired'
export type PositionSide = 'long' | 'short'
export type SignalType = 'long_entry' | 'short_entry' | 'long_exit' | 'short_exit' | 'hold'
export type SignalStrength = 'strong' | 'moderate' | 'weak'
export type RiskLevel = 'low' | 'medium' | 'high' | 'critical'
export type TimeInForce = 'GTC' | 'IOC' | 'FOK' | 'GTD'

// User & Account
export interface User {
  id: string
  email: string
  created_at: string
  updated_at: string
}

export interface ExchangeAccount {
  id: string
  user_id: string
  exchange_id: ExchangeId
  api_key_encrypted: string
  api_secret_encrypted: string
  passphrase_encrypted?: string
  is_testnet: boolean
  is_active: boolean
  created_at: string
  updated_at: string
}

// Market Data
export interface Ticker {
  symbol: string
  exchange: ExchangeId
  last: number
  bid: number
  ask: number
  high24h: number
  low24h: number
  volume24h: number
  change24h: number
  changePercent24h: number
  timestamp: number
}

export interface OHLCV {
  timestamp: number
  open: number
  high: number
  low: number
  close: number
  volume: number
}

export interface OrderBook {
  symbol: string
  exchange: ExchangeId
  bids: [number, number][] // [price, amount][]
  asks: [number, number][]
  timestamp: number
}

// Orders
export interface Order {
  id: string
  user_id: string
  exchange_id: ExchangeId
  exchange_order_id?: string
  symbol: string
  side: OrderSide
  type: OrderType
  status: OrderStatus
  price?: number
  amount: number
  filled: number
  remaining: number
  average_price?: number
  stop_price?: number
  time_in_force: TimeInForce
  reduce_only: boolean
  post_only: boolean
  leverage?: number
  margin_mode?: 'cross' | 'isolated'
  client_order_id?: string
  signal_id?: string
  error_message?: string
  created_at: string
  updated_at: string
  filled_at?: string
}

export interface CreateOrderParams {
  user_id: string
  exchange_id: ExchangeId
  symbol: string
  side: OrderSide
  type: OrderType
  amount: number
  price?: number
  stop_price?: number
  time_in_force?: TimeInForce
  reduce_only?: boolean
  post_only?: boolean
  leverage?: number
  margin_mode?: 'cross' | 'isolated'
  client_order_id?: string
  signal_id?: string
}

// Positions
export interface Position {
  id: string
  user_id: string
  exchange_id: ExchangeId
  symbol: string
  side: PositionSide
  size: number
  entry_price: number
  mark_price: number
  liquidation_price?: number
  unrealized_pnl: number
  realized_pnl: number
  leverage: number
  margin_mode: 'cross' | 'isolated'
  margin: number
  maintenance_margin: number
  created_at: string
  updated_at: string
}

// Signals
export interface TradingSignal {
  id: string
  user_id?: string
  symbol: string
  exchange_id?: ExchangeId
  type: SignalType
  strength: SignalStrength
  confidence: number
  entry_price?: number
  stop_loss?: number
  take_profit?: number
  risk_reward_ratio?: number
  indicators: SignalIndicators
  reasoning?: string
  expires_at?: string
  created_at: string
}

export interface SignalIndicators {
  rsi?: number
  macd?: { value: number; signal: number; histogram: number }
  ema?: { short: number; long: number }
  bollinger?: { upper: number; middle: number; lower: number }
  atr?: number
  volume_trend?: 'increasing' | 'decreasing' | 'stable'
  trend?: 'bullish' | 'bearish' | 'neutral'
  support?: number
  resistance?: number
}

// Risk Management
export interface RiskMetrics {
  user_id: string
  portfolio_value: number
  total_exposure: number
  exposure_percent: number
  unrealized_pnl: number
  realized_pnl_today: number
  max_drawdown: number
  current_drawdown: number
  risk_level: RiskLevel
  margin_usage_percent: number
  available_margin: number
  positions_count: number
  open_orders_count: number
  daily_loss_limit: number
  daily_loss_used: number
  updated_at: string
}

// Trades (filled orders)
export interface Trade {
  id: string
  user_id: string
  exchange_id: ExchangeId
  order_id: string
  exchange_trade_id?: string
  symbol: string
  side: OrderSide
  price: number
  amount: number
  fee: number
  fee_currency: string
  realized_pnl?: number
  created_at: string
}

// Balance
export interface Balance {
  user_id: string
  exchange_id: ExchangeId
  currency: string
  total: number
  available: number
  locked: number
  updated_at: string
}

// Reconciliation
export interface ReconciliationResult {
  id: string
  user_id: string
  exchange_id: ExchangeId
  type: 'orders' | 'positions' | 'balances'
  status: 'success' | 'discrepancy' | 'error'
  local_count: number
  exchange_count: number
  matched: number
  discrepancies: ReconciliationDiscrepancy[]
  error_message?: string
  started_at: string
  completed_at: string
}

export interface ReconciliationDiscrepancy {
  type: 'missing_local' | 'missing_exchange' | 'value_mismatch' | 'status_mismatch'
  entity_type: 'order' | 'position' | 'balance'
  entity_id: string
  local_value?: unknown
  exchange_value?: unknown
  field?: string
  action_taken?: 'synced' | 'flagged' | 'ignored'
}

// Job Queue Types
export interface JobData {
  userId?: string
  exchangeId?: ExchangeId
  symbol?: string
  priority?: number
}

export interface PriceSyncJobData extends JobData {
  symbols: string[]
}

export interface SignalGenerationJobData extends JobData {
  symbol: string
  timeframe: string
}

export interface OrderReconciliationJobData extends JobData {
  userId: string
  exchangeId: ExchangeId
}

export interface PositionSyncJobData extends JobData {
  userId: string
  exchangeId: ExchangeId
}

export interface RiskMonitorJobData extends JobData {
  userId: string
}

// API Response Types
export interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  error?: {
    code: string
    message: string
    details?: unknown
  }
  meta?: {
    timestamp: number
    request_id: string
  }
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number
    limit: number
    total: number
    total_pages: number
  }
}

// WebSocket Event Types
export interface WSEvent {
  type: string
  channel: string
  data: unknown
  timestamp: number
}

export interface WSTickerEvent extends WSEvent {
  type: 'ticker'
  data: Ticker
}

export interface WSOrderEvent extends WSEvent {
  type: 'order_update'
  data: Order
}

export interface WSPositionEvent extends WSEvent {
  type: 'position_update'
  data: Position
}

export interface WSSignalEvent extends WSEvent {
  type: 'new_signal'
  data: TradingSignal
}

// Exchange Adapter Interface
export interface ExchangeAdapter {
  id: ExchangeId
  name: string
  isTestnet: boolean
  
  // Connection
  connect(): Promise<void>
  disconnect(): Promise<void>
  isConnected(): boolean
  
  // Market Data
  getTicker(symbol: string): Promise<Ticker>
  getTickers(symbols: string[]): Promise<Ticker[]>
  getOrderBook(symbol: string, limit?: number): Promise<OrderBook>
  getOHLCV(symbol: string, timeframe: string, limit?: number): Promise<OHLCV[]>
  
  // Trading
  createOrder(params: CreateOrderParams): Promise<Order>
  cancelOrder(orderId: string, symbol: string): Promise<boolean>
  getOrder(orderId: string, symbol: string): Promise<Order | null>
  getOpenOrders(symbol?: string): Promise<Order[]>
  getOrderHistory(symbol?: string, limit?: number): Promise<Order[]>
  
  // Positions
  getPositions(symbol?: string): Promise<Position[]>
  closePosition(symbol: string, side?: PositionSide): Promise<Order>
  setLeverage(symbol: string, leverage: number): Promise<void>
  setMarginMode(symbol: string, mode: 'cross' | 'isolated'): Promise<void>
  
  // Account
  getBalances(): Promise<Balance[]>
  getTrades(symbol?: string, limit?: number): Promise<Trade[]>
  
  // WebSocket
  subscribeToTicker(symbol: string, callback: (ticker: Ticker) => void): void
  subscribeToOrderBook(symbol: string, callback: (orderBook: OrderBook) => void): void
  subscribeToOrders(callback: (order: Order) => void): void
  subscribeToPositions(callback: (position: Position) => void): void
  unsubscribe(channel: string): void
}

// Configuration
export interface ExchangeConfig {
  apiKey: string
  apiSecret: string
  passphrase?: string
  isTestnet: boolean
  timeout?: number
  rateLimit?: number
}

export interface AppConfig {
  port: number
  nodeEnv: string
  databaseUrl: string
  redisUrl: string
  jwtSecret: string
  encryptionKey: string
  corsOrigins: string[]
}
