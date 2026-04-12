'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { TrendingUp, TrendingDown, Minus, Target, StopCircle, Zap } from 'lucide-react'
import type { TradingSignal } from '@/types/crypto'

interface SignalPanelProps {
  signals: TradingSignal[]
  isLoading?: boolean
}

function formatPrice(price: number): string {
  if (price >= 1000) {
    return `$${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }
  return `$${price.toFixed(4)}`
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
}

function SignalIcon({ type }: { type: TradingSignal['type'] }) {
  switch (type) {
    case 'BUY':
      return <TrendingUp className="w-5 h-5" />
    case 'SELL':
      return <TrendingDown className="w-5 h-5" />
    default:
      return <Minus className="w-5 h-5" />
  }
}

function SignalCard({ signal }: { signal: TradingSignal }) {
  const typeStyles = {
    BUY: 'bg-signal-bullish/10 border-signal-bullish/30 text-signal-bullish',
    SELL: 'bg-signal-bearish/10 border-signal-bearish/30 text-signal-bearish',
    HOLD: 'bg-signal-neutral/10 border-signal-neutral/30 text-signal-neutral',
  }

  const strengthColors = {
    STRONG: 'bg-primary text-primary-foreground',
    MODERATE: 'bg-primary/60 text-primary-foreground',
    WEAK: 'bg-muted text-muted-foreground',
  }

  return (
    <div className={`p-4 rounded-xl border ${typeStyles[signal.type]} transition-all hover:scale-[1.02]`}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${typeStyles[signal.type]}`}>
            <SignalIcon type={signal.type} />
          </div>
          <div>
            <div className="font-semibold">{signal.symbol}</div>
            <div className="text-xs opacity-70">{formatTime(signal.timestamp)}</div>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <Badge variant="outline" className={strengthColors[signal.strength]}>
            {signal.strength}
          </Badge>
          <div className="flex items-center gap-1 text-xs">
            <Zap className="w-3 h-3" />
            {signal.confidence.toFixed(0)}%
          </div>
        </div>
      </div>

      <p className="text-sm mb-3 opacity-90">{signal.reason}</p>

      <div className="grid grid-cols-3 gap-2 text-xs">
        <div className="bg-background/30 rounded-lg p-2 text-center">
          <div className="text-muted-foreground mb-1">Entry</div>
          <div className="font-mono font-medium">{formatPrice(signal.entryPrice)}</div>
        </div>
        <div className="bg-background/30 rounded-lg p-2 text-center">
          <div className="flex items-center justify-center gap-1 text-muted-foreground mb-1">
            <Target className="w-3 h-3" />
            Target
          </div>
          <div className="font-mono font-medium text-signal-bullish">{formatPrice(signal.targetPrice)}</div>
        </div>
        <div className="bg-background/30 rounded-lg p-2 text-center">
          <div className="flex items-center justify-center gap-1 text-muted-foreground mb-1">
            <StopCircle className="w-3 h-3" />
            Stop
          </div>
          <div className="font-mono font-medium text-signal-bearish">{formatPrice(signal.stopLoss)}</div>
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-current/10 flex justify-between text-xs">
        <span className="opacity-70">R:R Ratio</span>
        <span className="font-mono font-medium">{signal.riskRewardRatio.toFixed(2)}</span>
      </div>
    </div>
  )
}

export function SignalPanel({ signals, isLoading }: SignalPanelProps) {
  if (isLoading) {
    return (
      <Card className="bg-card/50 border-border/50 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="text-lg">Trading Signals</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-48">
            <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="bg-card/50 border-border/50 backdrop-blur-sm">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Trading Signals</CardTitle>
          <Badge variant="outline" className="text-xs">
            {signals.length} Active
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {signals.map((signal) => (
            <SignalCard key={signal.id} signal={signal} />
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
