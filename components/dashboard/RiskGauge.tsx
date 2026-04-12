'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { AlertTriangle, Shield, Flame, Skull } from 'lucide-react'
import type { RiskMetrics } from '@/types/crypto'

interface RiskGaugeProps {
  metrics: RiskMetrics | null
  isLoading?: boolean
}

function RiskIcon({ level }: { level: RiskMetrics['overallRisk'] }) {
  switch (level) {
    case 'LOW':
      return <Shield className="w-6 h-6 text-signal-bullish" />
    case 'MEDIUM':
      return <AlertTriangle className="w-6 h-6 text-yellow-500" />
    case 'HIGH':
      return <Flame className="w-6 h-6 text-orange-500" />
    case 'EXTREME':
      return <Skull className="w-6 h-6 text-signal-bearish" />
  }
}

function getRiskColor(score: number): string {
  if (score < 25) return 'text-signal-bullish'
  if (score < 50) return 'text-yellow-500'
  if (score < 75) return 'text-orange-500'
  return 'text-signal-bearish'
}

function getGaugeColor(score: number): string {
  if (score < 25) return 'oklch(0.72 0.19 145)'
  if (score < 50) return 'oklch(0.80 0.15 85)'
  if (score < 75) return 'oklch(0.70 0.18 45)'
  return 'oklch(0.60 0.22 25)'
}

function MetricBar({ label, value, max = 100 }: { label: string; value: number; max?: number }) {
  const percentage = Math.min((value / max) * 100, 100)
  
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-mono">{value.toFixed(1)}%</span>
      </div>
      <div className="h-1.5 bg-muted rounded-full overflow-hidden">
        <div 
          className="h-full rounded-full transition-all duration-500"
          style={{ 
            width: `${percentage}%`,
            backgroundColor: getGaugeColor(value),
          }}
        />
      </div>
    </div>
  )
}

export function RiskGauge({ metrics, isLoading }: RiskGaugeProps) {
  if (isLoading || !metrics) {
    return (
      <Card className="bg-card/50 border-border/50 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="text-lg">Risk Analysis</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-48">
            <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
          </div>
        </CardContent>
      </Card>
    )
  }

  // Calculate gauge rotation (0 to 180 degrees)
  const rotation = (metrics.riskScore / 100) * 180

  return (
    <Card className="bg-card/50 border-border/50 backdrop-blur-sm">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Risk Analysis</CardTitle>
          <RiskIcon level={metrics.overallRisk} />
        </div>
      </CardHeader>
      <CardContent>
        {/* Gauge */}
        <div className="relative flex items-center justify-center mb-6">
          <div className="relative w-40 h-20 overflow-hidden">
            {/* Background arc */}
            <div 
              className="absolute inset-0 rounded-t-full border-8 border-muted"
              style={{ borderBottom: 'none' }}
            />
            {/* Colored arc */}
            <div 
              className="absolute inset-0 rounded-t-full border-8 origin-bottom transition-transform duration-700"
              style={{ 
                borderBottom: 'none',
                borderColor: getGaugeColor(metrics.riskScore),
                clipPath: `polygon(0% 100%, 50% 100%, 50% 0%, 0% 0%)`,
                transform: `rotate(${rotation}deg)`,
              }}
            />
            {/* Center label */}
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 text-center">
              <div className={`text-3xl font-bold ${getRiskColor(metrics.riskScore)}`}>
                {metrics.riskScore.toFixed(0)}
              </div>
              <div className="text-xs text-muted-foreground uppercase tracking-wider">
                {metrics.overallRisk}
              </div>
            </div>
          </div>
        </div>

        {/* Sentiment */}
        <div className="mb-4 p-3 rounded-lg bg-muted/30">
          <div className="flex justify-between items-center mb-1">
            <span className="text-sm text-muted-foreground">Market Sentiment</span>
            <span className={`text-sm font-medium ${metrics.marketSentiment > 0 ? 'text-signal-bullish' : 'text-signal-bearish'}`}>
              {metrics.marketSentiment > 0 ? 'Bullish' : 'Bearish'}
            </span>
          </div>
          <div className="h-2 bg-muted rounded-full overflow-hidden flex">
            <div 
              className="bg-signal-bearish h-full"
              style={{ width: `${50 - metrics.marketSentiment / 2}%` }}
            />
            <div 
              className="bg-signal-bullish h-full"
              style={{ width: `${50 + metrics.marketSentiment / 2}%` }}
            />
          </div>
        </div>

        {/* Metrics */}
        <div className="space-y-3">
          <MetricBar label="Volatility Index" value={metrics.volatilityIndex} />
          <MetricBar label="Liquidation Risk" value={metrics.liquidationRisk} />
          <MetricBar label="Drawdown Risk" value={metrics.drawdownRisk} />
          <MetricBar label="Correlation Risk" value={metrics.correlationRisk} />
        </div>
      </CardContent>
    </Card>
  )
}
