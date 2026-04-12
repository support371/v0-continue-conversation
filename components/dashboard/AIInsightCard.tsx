'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Brain, TrendingUp, TrendingDown, Minus, Clock, Sparkles } from 'lucide-react'
import type { AIInsight } from '@/types/crypto'

interface AIInsightCardProps {
  insights: AIInsight[]
  isLoading?: boolean
}

function SentimentIcon({ sentiment }: { sentiment: AIInsight['sentiment'] }) {
  switch (sentiment) {
    case 'bullish':
      return <TrendingUp className="w-4 h-4 text-signal-bullish" />
    case 'bearish':
      return <TrendingDown className="w-4 h-4 text-signal-bearish" />
    default:
      return <Minus className="w-4 h-4 text-signal-neutral" />
  }
}

function formatTimeAgo(date: Date): string {
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(minutes / 60)
  
  if (hours > 0) return `${hours}h ago`
  if (minutes > 0) return `${minutes}m ago`
  return 'Just now'
}

function InsightItem({ insight }: { insight: AIInsight }) {
  const sentimentStyles = {
    bullish: 'border-signal-bullish/20 bg-signal-bullish/5',
    bearish: 'border-signal-bearish/20 bg-signal-bearish/5',
    neutral: 'border-signal-neutral/20 bg-signal-neutral/5',
  }

  return (
    <div className={`p-4 rounded-xl border ${sentimentStyles[insight.sentiment]} transition-all hover:scale-[1.01]`}>
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
          <Brain className="w-5 h-5 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h4 className="font-medium text-sm truncate">{insight.title}</h4>
            <SentimentIcon sentiment={insight.sentiment} />
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed mb-2">
            {insight.summary}
          </p>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {insight.relatedSymbols.map((symbol) => (
                <Badge key={symbol} variant="outline" className="text-xs px-1.5 py-0">
                  {symbol}
                </Badge>
              ))}
            </div>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                {insight.confidence.toFixed(0)}%
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {formatTimeAgo(insight.timestamp)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export function AIInsightCard({ insights, isLoading }: AIInsightCardProps) {
  if (isLoading) {
    return (
      <Card className="bg-card/50 border-border/50 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Brain className="w-5 h-5 text-primary" />
            AI Insights
          </CardTitle>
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
          <CardTitle className="text-lg flex items-center gap-2">
            <Brain className="w-5 h-5 text-primary" />
            AI Insights
          </CardTitle>
          <Badge variant="outline" className="text-xs">
            {insights.length} New
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {insights.map((insight) => (
            <InsightItem key={insight.id} insight={insight} />
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
