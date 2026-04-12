'use client'

import { useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts'
import type { PriceCandle } from '@/types/crypto'

interface PriceChartProps {
  symbol: string
  candles: PriceCandle[]
  isLoading?: boolean
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
}

function formatPrice(value: number): string {
  if (value >= 1000) {
    return `$${(value / 1000).toFixed(1)}K`
  }
  return `$${value.toFixed(2)}`
}

export function PriceChart({ symbol, candles, isLoading }: PriceChartProps) {
  const chartData = useMemo(() => {
    return candles.map((candle) => ({
      time: formatTime(candle.timestamp),
      price: candle.close,
      high: candle.high,
      low: candle.low,
    }))
  }, [candles])

  const priceChange = useMemo(() => {
    if (candles.length < 2) return 0
    const first = candles[0].close
    const last = candles[candles.length - 1].close
    return ((last - first) / first) * 100
  }, [candles])

  const isPositive = priceChange >= 0

  if (isLoading) {
    return (
      <Card className="bg-card/50 border-border/50 backdrop-blur-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg flex items-center gap-2">
            {symbol} Price Chart
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="bg-card/50 border-border/50 backdrop-blur-sm">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            {symbol} Price Chart
          </CardTitle>
          <div className={`text-sm font-medium ${isPositive ? 'text-signal-bullish' : 'text-signal-bearish'}`}>
            {isPositive ? '+' : ''}{priceChange.toFixed(2)}%
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id={`gradient-${symbol}`} x1="0" y1="0" x2="0" y2="1">
                  <stop 
                    offset="0%" 
                    stopColor={isPositive ? 'oklch(0.72 0.19 145)' : 'oklch(0.60 0.22 25)'} 
                    stopOpacity={0.3} 
                  />
                  <stop 
                    offset="100%" 
                    stopColor={isPositive ? 'oklch(0.72 0.19 145)' : 'oklch(0.60 0.22 25)'} 
                    stopOpacity={0} 
                  />
                </linearGradient>
              </defs>
              <XAxis 
                dataKey="time" 
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'oklch(0.65 0 0)', fontSize: 10 }}
                interval="preserveStartEnd"
              />
              <YAxis 
                domain={['dataMin - 100', 'dataMax + 100']}
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'oklch(0.65 0 0)', fontSize: 10 }}
                tickFormatter={formatPrice}
                width={60}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'oklch(0.15 0.015 270)',
                  border: '1px solid oklch(0.28 0.02 270)',
                  borderRadius: '8px',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.3)',
                }}
                labelStyle={{ color: 'oklch(0.65 0 0)' }}
                itemStyle={{ color: 'oklch(0.95 0 0)' }}
                formatter={(value: number) => [`$${value.toLocaleString()}`, 'Price']}
              />
              <Area
                type="monotone"
                dataKey="price"
                stroke={isPositive ? 'oklch(0.72 0.19 145)' : 'oklch(0.60 0.22 25)'}
                strokeWidth={2}
                fill={`url(#gradient-${symbol})`}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
}
