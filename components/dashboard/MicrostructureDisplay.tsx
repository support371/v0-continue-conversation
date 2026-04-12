'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Layers, ArrowUpDown, Activity, Zap } from 'lucide-react'
import type { MicrostructureData } from '@/types/crypto'

interface MicrostructureDisplayProps {
  data: MicrostructureData | null
  isLoading?: boolean
}

function ImbalanceBar({ 
  value, 
  label, 
  icon: Icon 
}: { 
  value: number; 
  label: string; 
  icon: React.ElementType 
}) {
  // value is between -1 and 1
  const percentage = ((value + 1) / 2) * 100
  const isBullish = value > 0
  
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span className="flex items-center gap-2 text-muted-foreground">
          <Icon className="w-4 h-4" />
          {label}
        </span>
        <span className={`font-mono font-medium ${isBullish ? 'text-signal-bullish' : 'text-signal-bearish'}`}>
          {isBullish ? '+' : ''}{(value * 100).toFixed(1)}%
        </span>
      </div>
      <div className="h-2 bg-muted rounded-full overflow-hidden flex">
        <div 
          className="bg-signal-bearish h-full transition-all duration-300"
          style={{ width: `${100 - percentage}%` }}
        />
        <div 
          className="bg-signal-bullish h-full transition-all duration-300"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  )
}

function VolumeProfile({ data }: { data: MicrostructureData['volumeProfile'] }) {
  const maxVolume = Math.max(...data.map(d => d.volume))
  
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
        <Layers className="w-4 h-4" />
        Volume Profile
      </div>
      <div className="flex flex-col gap-0.5">
        {data.slice(0, 8).map((point, index) => (
          <div key={index} className="flex items-center gap-2">
            <span className="text-xs font-mono text-muted-foreground w-16">
              ${(point.price / 1000).toFixed(1)}K
            </span>
            <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
              <div 
                className="h-full bg-primary/60 rounded-full transition-all duration-300"
                style={{ width: `${(point.volume / maxVolume) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function MicrostructureDisplay({ data, isLoading }: MicrostructureDisplayProps) {
  if (isLoading || !data) {
    return (
      <Card className="bg-card/50 border-border/50 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="text-lg">Market Microstructure</CardTitle>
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
          <CardTitle className="text-lg">{data.symbol} Microstructure</CardTitle>
          <Badge variant="outline" className="text-xs font-mono">
            {data.timestamp.toLocaleTimeString()}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Key Metrics */}
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-lg bg-muted/30">
            <div className="text-xs text-muted-foreground mb-1">Bid-Ask Spread</div>
            <div className="text-lg font-mono font-medium">
              {(data.bidAskSpread * 100).toFixed(3)}%
            </div>
          </div>
          <div className="p-3 rounded-lg bg-muted/30">
            <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1">
              <Zap className="w-3 h-3" />
              Large Orders
            </div>
            <div className="text-lg font-mono font-medium">
              {data.largeOrdersDetected}
            </div>
          </div>
        </div>

        {/* Imbalance indicators */}
        <div className="space-y-4">
          <ImbalanceBar 
            value={data.orderBookImbalance} 
            label="Order Book Imbalance" 
            icon={ArrowUpDown}
          />
          <ImbalanceBar 
            value={data.tradeFlowImbalance} 
            label="Trade Flow Imbalance" 
            icon={Activity}
          />
        </div>

        {/* Volume Profile */}
        <VolumeProfile data={data.volumeProfile} />
      </CardContent>
    </Card>
  )
}
