// ============================================================================
// SHARED CONSTANTS - Used by API, Worker, and Frontend
// ============================================================================

// Supported Exchanges
export const EXCHANGES = {
  BTCC: 'btcc',
  BITGET: 'bitget',
} as const

// Supported Trading Pairs (USDT Perpetuals)
export const TRADING_PAIRS = {
  BTCC: [
    'BTC/USDT:USDT',
    'ETH/USDT:USDT',
    'SOL/USDT:USDT',
    'XRP/USDT:USDT',
    'DOGE/USDT:USDT',
    'ADA/USDT:USDT',
  ],
  BITGET: [
    'BTCUSDT',
    'ETHUSDT',
    'SOLUSDT',
    'XRPUSDT',
    'DOGEUSDT',
    'ADAUSDT',
  ],
} as const

// Symbol Mapping (unified to ccxt format)
export const SYMBOL_MAP: Record<string, Record<string, string>> = {
  btcc: {
    'BTCUSDT': 'BTC/USDT:USDT',
    'ETHUSDT': 'ETH/USDT:USDT',
    'SOLUSDT': 'SOL/USDT:USDT',
    'XRPUSDT': 'XRP/USDT:USDT',
    'DOGEUSDT': 'DOGE/USDT:USDT',
    'ADAUSDT': 'ADA/USDT:USDT',
  },
  bitget: {
    'BTC/USDT:USDT': 'BTCUSDT',
    'ETH/USDT:USDT': 'ETHUSDT',
    'SOL/USDT:USDT': 'SOLUSDT',
    'XRP/USDT:USDT': 'XRPUSDT',
    'DOGE/USDT:USDT': 'DOGEUSDT',
    'ADA/USDT:USDT': 'ADAUSDT',
  },
}

// Job Queue Names
export const QUEUES = {
  PRICE_SYNC: 'price-sync',
  SIGNAL_GENERATION: 'signal-generation',
  ORDER_RECONCILIATION: 'order-reconciliation',
  POSITION_SYNC: 'position-sync',
  RISK_MONITOR: 'risk-monitor',
  ORDER_EXECUTION: 'order-execution',
  NOTIFICATIONS: 'notifications',
} as const

// Job Intervals (milliseconds)
export const JOB_INTERVALS = {
  PRICE_SYNC: 3000,           // 3 seconds
  SIGNAL_GENERATION: 15000,    // 15 seconds
  ORDER_RECONCILIATION: 30000, // 30 seconds
  POSITION_SYNC: 10000,        // 10 seconds
  RISK_MONITOR: 5000,          // 5 seconds
} as const

// Rate Limits (requests per minute)
export const RATE_LIMITS = {
  BTCC: {
    PUBLIC: 120,
    PRIVATE: 60,
    ORDER: 30,
  },
  BITGET: {
    PUBLIC: 100,
    PRIVATE: 50,
    ORDER: 20,
  },
} as const

// Risk Management Thresholds
export const RISK_THRESHOLDS = {
  MAX_POSITION_SIZE_PERCENT: 10,    // Max 10% of portfolio per position
  MAX_TOTAL_EXPOSURE_PERCENT: 50,   // Max 50% total exposure
  MAX_DAILY_LOSS_PERCENT: 5,        // Max 5% daily loss
  MARGIN_WARNING_PERCENT: 70,       // Warning at 70% margin usage
  MARGIN_CRITICAL_PERCENT: 85,      // Critical at 85% margin usage
  MAX_LEVERAGE: 20,                 // Max leverage allowed
  MIN_STOP_LOSS_PERCENT: 1,         // Minimum 1% stop loss
  MAX_STOP_LOSS_PERCENT: 10,        // Maximum 10% stop loss
} as const

// Signal Generation Parameters
export const SIGNAL_PARAMS = {
  RSI_OVERSOLD: 30,
  RSI_OVERBOUGHT: 70,
  RSI_PERIOD: 14,
  EMA_SHORT_PERIOD: 9,
  EMA_LONG_PERIOD: 21,
  MACD_FAST: 12,
  MACD_SLOW: 26,
  MACD_SIGNAL: 9,
  BB_PERIOD: 20,
  BB_STDDEV: 2,
  ATR_PERIOD: 14,
  MIN_CONFIDENCE: 0.6,
  SIGNAL_EXPIRY_MINUTES: 15,
} as const

// Timeframes
export const TIMEFRAMES = {
  '1m': 60000,
  '5m': 300000,
  '15m': 900000,
  '1h': 3600000,
  '4h': 14400000,
  '1d': 86400000,
} as const

// Order Defaults
export const ORDER_DEFAULTS = {
  TIME_IN_FORCE: 'GTC',
  SLIPPAGE_PERCENT: 0.1,
  RETRY_ATTEMPTS: 3,
  RETRY_DELAY_MS: 1000,
} as const

// WebSocket Channels
export const WS_CHANNELS = {
  TICKER: 'ticker',
  ORDER_BOOK: 'orderbook',
  TRADES: 'trades',
  ORDERS: 'orders',
  POSITIONS: 'positions',
  BALANCE: 'balance',
  SIGNALS: 'signals',
} as const

// Error Codes
export const ERROR_CODES = {
  // General
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  NOT_FOUND: 'NOT_FOUND',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  RATE_LIMITED: 'RATE_LIMITED',
  
  // Exchange
  EXCHANGE_ERROR: 'EXCHANGE_ERROR',
  EXCHANGE_UNAVAILABLE: 'EXCHANGE_UNAVAILABLE',
  INVALID_API_KEY: 'INVALID_API_KEY',
  INSUFFICIENT_BALANCE: 'INSUFFICIENT_BALANCE',
  ORDER_NOT_FOUND: 'ORDER_NOT_FOUND',
  ORDER_REJECTED: 'ORDER_REJECTED',
  POSITION_NOT_FOUND: 'POSITION_NOT_FOUND',
  
  // Risk
  RISK_LIMIT_EXCEEDED: 'RISK_LIMIT_EXCEEDED',
  DAILY_LOSS_LIMIT: 'DAILY_LOSS_LIMIT',
  MARGIN_INSUFFICIENT: 'MARGIN_INSUFFICIENT',
  LEVERAGE_EXCEEDED: 'LEVERAGE_EXCEEDED',
  
  // Reconciliation
  RECONCILIATION_FAILED: 'RECONCILIATION_FAILED',
  SYNC_DISCREPANCY: 'SYNC_DISCREPANCY',
} as const

// HTTP Status Codes
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
} as const
