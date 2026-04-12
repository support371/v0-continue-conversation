'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Header } from '@/components/dashboard/Header'
import { PriceTicker } from '@/components/dashboard/PriceTicker'
import { PriceChart } from '@/components/dashboard/PriceChart'
import { SignalPanel } from '@/components/dashboard/SignalPanel'
import { RiskGauge } from '@/components/dashboard/RiskGauge'
import { AIInsightCard } from '@/components/dashboard/AIInsightCard'
import { MicrostructureDisplay } from '@/components/dashboard/MicrostructureDisplay'
import { SettingsModal } from '@/components/dashboard/SettingsModal'
import { useCryptoPrices, usePriceHistory } from '@/hooks/useCryptoPrices'
import { useSignalEngine } from '@/hooks/useSignalEngine'
import { useAIInsights, useMicrostructure } from '@/hooks/useAIInsights'
import type { Profile, UserSettings } from '@/types/crypto'
import type { User } from '@supabase/supabase-js'

const DEFAULT_SYMBOLS = ['BTC', 'ETH', 'SOL', 'XRP', 'ADA', 'DOGE']

export default function DashboardPage() {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [settings, setSettings] = useState<UserSettings | null>(null)
  const [selectedSymbol, setSelectedSymbol] = useState('BTC')
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  
  const router = useRouter()
  const supabase = createClient()

  // Data hooks
  const { prices, isLoading: pricesLoading } = useCryptoPrices(DEFAULT_SYMBOLS)
  const { candles, isLoading: candlesLoading } = usePriceHistory(selectedSymbol)
  const { signals, riskMetrics, isLoading: signalsLoading } = useSignalEngine(DEFAULT_SYMBOLS.slice(0, 3))
  const { insights, isLoading: insightsLoading } = useAIInsights()
  const { data: microstructure, isLoading: microLoading } = useMicrostructure(selectedSymbol)

  useEffect(() => {
    async function loadUserData() {
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        router.push('/auth/login')
        return
      }

      setUser(user)

      // Load profile
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()

      if (profileData) {
        setProfile({
          id: profileData.id,
          displayName: profileData.display_name,
          avatarUrl: profileData.avatar_url,
          createdAt: new Date(profileData.created_at),
          updatedAt: new Date(profileData.updated_at),
        })
      }

      // Load settings
      const { data: settingsData } = await supabase
        .from('user_settings')
        .select('*')
        .eq('user_id', user.id)
        .single()

      if (settingsData) {
        setSettings({
          id: settingsData.id,
          userId: settingsData.user_id,
          riskTolerance: settingsData.risk_tolerance,
          notificationsEnabled: settingsData.notifications_enabled,
          emailAlerts: settingsData.email_alerts,
          selectedSymbols: settingsData.selected_symbols,
          signalThreshold: settingsData.signal_threshold,
          darkMode: settingsData.dark_mode,
          createdAt: new Date(settingsData.created_at),
          updatedAt: new Date(settingsData.updated_at),
        })
      }

      setIsLoading(false)
    }

    loadUserData()
  }, [router, supabase])

  async function handleSettingsSave(newSettings: Partial<UserSettings>) {
    if (!user) return

    const { error } = await supabase
      .from('user_settings')
      .upsert({
        user_id: user.id,
        risk_tolerance: newSettings.riskTolerance,
        notifications_enabled: newSettings.notificationsEnabled,
        email_alerts: newSettings.emailAlerts,
        selected_symbols: newSettings.selectedSymbols,
        signal_threshold: newSettings.signalThreshold,
        updated_at: new Date().toISOString(),
      })

    if (!error && settings) {
      setSettings({ ...settings, ...newSettings })
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-3 border-primary/30 border-t-primary rounded-full animate-spin" />
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <Header 
        profile={profile} 
        onOpenSettings={() => setIsSettingsOpen(true)} 
      />

      <main className="p-4 md:p-6 max-w-7xl mx-auto space-y-6">
        {/* Price Ticker */}
        <section>
          <PriceTicker 
            prices={prices} 
            selectedSymbol={selectedSymbol}
            onSelectSymbol={setSelectedSymbol}
          />
        </section>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Chart & Signals */}
          <div className="lg:col-span-2 space-y-6">
            <PriceChart 
              symbol={selectedSymbol} 
              candles={candles} 
              isLoading={candlesLoading}
            />
            <SignalPanel 
              signals={signals} 
              isLoading={signalsLoading}
            />
          </div>

          {/* Right Column - Risk & Insights */}
          <div className="space-y-6">
            <RiskGauge 
              metrics={riskMetrics} 
              isLoading={signalsLoading}
            />
            <MicrostructureDisplay 
              data={microstructure} 
              isLoading={microLoading}
            />
          </div>
        </div>

        {/* AI Insights - Full Width */}
        <section>
          <AIInsightCard 
            insights={insights} 
            isLoading={insightsLoading}
          />
        </section>
      </main>

      <SettingsModal 
        open={isSettingsOpen}
        onOpenChange={setIsSettingsOpen}
        settings={settings}
        onSave={handleSettingsSave}
      />
    </div>
  )
}
