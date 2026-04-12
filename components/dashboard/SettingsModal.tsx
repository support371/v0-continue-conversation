'use client'

import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Slider } from '@/components/ui/slider'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Bell, Shield, Activity, Save, X } from 'lucide-react'
import type { UserSettings } from '@/types/crypto'

interface SettingsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  settings: UserSettings | null
  onSave: (settings: Partial<UserSettings>) => Promise<void>
}

const AVAILABLE_SYMBOLS = ['BTC', 'ETH', 'SOL', 'XRP', 'ADA', 'DOGE', 'AVAX', 'DOT', 'MATIC', 'LINK']

export function SettingsModal({ open, onOpenChange, settings, onSave }: SettingsModalProps) {
  const [riskTolerance, setRiskTolerance] = useState<UserSettings['riskTolerance']>('moderate')
  const [notificationsEnabled, setNotificationsEnabled] = useState(true)
  const [emailAlerts, setEmailAlerts] = useState(false)
  const [selectedSymbols, setSelectedSymbols] = useState<string[]>(['BTC', 'ETH', 'SOL'])
  const [signalThreshold, setSignalThreshold] = useState(70)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (settings) {
      setRiskTolerance(settings.riskTolerance)
      setNotificationsEnabled(settings.notificationsEnabled)
      setEmailAlerts(settings.emailAlerts)
      setSelectedSymbols(settings.selectedSymbols)
      setSignalThreshold(settings.signalThreshold)
    }
  }, [settings])

  function toggleSymbol(symbol: string) {
    setSelectedSymbols(prev => 
      prev.includes(symbol) 
        ? prev.filter(s => s !== symbol)
        : [...prev, symbol]
    )
  }

  async function handleSave() {
    setIsSaving(true)
    await onSave({
      riskTolerance,
      notificationsEnabled,
      emailAlerts,
      selectedSymbols,
      signalThreshold,
    })
    setIsSaving(false)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg bg-card border-border/50">
        <DialogHeader>
          <DialogTitle className="text-xl">Settings</DialogTitle>
          <DialogDescription>
            Customize your trading dashboard experience
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="general" className="mt-4">
          <TabsList className="grid grid-cols-3 w-full">
            <TabsTrigger value="general" className="text-sm">
              <Activity className="w-4 h-4 mr-2" />
              General
            </TabsTrigger>
            <TabsTrigger value="notifications" className="text-sm">
              <Bell className="w-4 h-4 mr-2" />
              Alerts
            </TabsTrigger>
            <TabsTrigger value="risk" className="text-sm">
              <Shield className="w-4 h-4 mr-2" />
              Risk
            </TabsTrigger>
          </TabsList>

          <TabsContent value="general" className="space-y-6 mt-6">
            {/* Symbol Selection */}
            <div className="space-y-3">
              <Label>Tracked Cryptocurrencies</Label>
              <p className="text-xs text-muted-foreground">
                Select which cryptocurrencies to monitor for signals
              </p>
              <div className="flex flex-wrap gap-2">
                {AVAILABLE_SYMBOLS.map((symbol) => (
                  <Badge
                    key={symbol}
                    variant={selectedSymbols.includes(symbol) ? 'default' : 'outline'}
                    className="cursor-pointer transition-all hover:scale-105"
                    onClick={() => toggleSymbol(symbol)}
                  >
                    {symbol}
                    {selectedSymbols.includes(symbol) && (
                      <X className="w-3 h-3 ml-1" />
                    )}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Signal Threshold */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Signal Confidence Threshold</Label>
                <span className="text-sm font-mono text-primary">{signalThreshold}%</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Only show signals with confidence above this threshold
              </p>
              <Slider
                value={[signalThreshold]}
                onValueChange={([value]) => setSignalThreshold(value)}
                min={50}
                max={95}
                step={5}
                className="py-2"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>More signals</span>
                <span>Higher quality</span>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="notifications" className="space-y-6 mt-6">
            {/* Push Notifications */}
            <div className="flex items-center justify-between p-4 rounded-lg bg-muted/30">
              <div className="space-y-1">
                <Label>Push Notifications</Label>
                <p className="text-xs text-muted-foreground">
                  Get instant alerts for new trading signals
                </p>
              </div>
              <Switch
                checked={notificationsEnabled}
                onCheckedChange={setNotificationsEnabled}
              />
            </div>

            {/* Email Alerts */}
            <div className="flex items-center justify-between p-4 rounded-lg bg-muted/30">
              <div className="space-y-1">
                <Label>Email Alerts</Label>
                <p className="text-xs text-muted-foreground">
                  Receive daily signal summaries via email
                </p>
              </div>
              <Switch
                checked={emailAlerts}
                onCheckedChange={setEmailAlerts}
              />
            </div>
          </TabsContent>

          <TabsContent value="risk" className="space-y-6 mt-6">
            {/* Risk Tolerance */}
            <div className="space-y-4">
              <Label>Risk Tolerance</Label>
              <p className="text-xs text-muted-foreground">
                This affects signal filtering and risk analysis thresholds
              </p>
              <div className="grid grid-cols-3 gap-3">
                {(['conservative', 'moderate', 'aggressive'] as const).map((level) => (
                  <button
                    key={level}
                    onClick={() => setRiskTolerance(level)}
                    className={`
                      p-4 rounded-lg border text-center transition-all
                      ${riskTolerance === level 
                        ? 'bg-primary/10 border-primary/30 text-primary' 
                        : 'bg-muted/30 border-border/50 hover:bg-muted/50'
                      }
                    `}
                  >
                    <div className="font-medium capitalize mb-1">{level}</div>
                    <div className="text-xs text-muted-foreground">
                      {level === 'conservative' && 'Lower risk, fewer signals'}
                      {level === 'moderate' && 'Balanced approach'}
                      {level === 'aggressive' && 'Higher risk tolerance'}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Risk Warning */}
            <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/20">
              <p className="text-sm text-destructive">
                <strong>Disclaimer:</strong> Trading cryptocurrencies involves significant risk. 
                Past performance is not indicative of future results. 
                Always do your own research before making trading decisions.
              </p>
            </div>
          </TabsContent>
        </Tabs>

        {/* Actions */}
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-border/50">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                Saving...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Save className="w-4 h-4" />
                Save Changes
              </span>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
