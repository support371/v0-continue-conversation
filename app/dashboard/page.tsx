'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client'
import { ErrorBoundary } from '@/components/error-boundary'
import { Header } from '@/components/dashboard/Header'
import { PriceTicker } from '@/components/dashboard/PriceTicker'
import { PriceChart } from '@/components/dashboard/PriceChart'
import { SignalPanel } from '@/components/dashboard/SignalPanel'
import { RiskGauge } from '@/components/dashboard/RiskGauge'
import { AIInsightCard } from '@/components/dashboard/AIInsightCard'
import { MicrostructureDisplay } from '@/components/dashboard/MicrostructureDisplay'
import { SettingsModal } from '@/components/dashboard/SettingsModal'
import { DashboardSkeleton } from '@/components/dashboard/DashboardSkeleton'
import { useCryptoPrices, usePriceHistory } from '@/hooks/useCryptoPrices'
import { useSignalEngine } from '@/hooks/useSignalEngine'
import { useAIInsights, useMicrostructure } from '@/hooks/useAIInsights'
import { toast } from 'sonner'
import type { Profile, UserSettings } from '@/types/crypto'
import type { User } from '@supabase/supabase-js'

const DEFAULT_SYMBOLS = ['BTC', 'ETH', 'SOL', 'XRP', 'ADA', 'DOGE']

// Demo user for when Supabase is not configured
const DEMO_PROFILE: Profile = {
  id: 'demo-user',
  displayName: 'Demo User',
  avatarUrl: null,
  createdAt: new Date(),
  updatedAt: new Date(),
}

const DEMO_SETTINGS: UserSettings = {
  id: 'demo-settings',
  userId: 'demo-user',
  riskTolerance: 'medium',
  notificationsEnabled: true,
  emailAlerts: false,
  selectedSymbols: DEFAULT_SYMBOLS,
  signalThreshold: 0.7,
  darkMode: true,
  createdAt: new Date(),
  updatedAt: new Date(),
}

export default function DashboardPage() {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [settings, setSettings] = useState<UserSettings | null>(null)
  const [selectedSymbol, setSelectedSymbol] = useState('BTC')
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isDemoMode, setIsDemoMode] = useState(false)
  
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
      // Demo mode - Supabase not configured
      if (!supabase) {
        setIsDemoMode(true)
        setProfile(DEMO_PROFILE)
        setSettings(DEMO_SETTINGS)
        setIsLoading(false)
        return
      }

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
    // Demo mode - just update local state
    if (isDemoMode || !supabase) {
      if (settings) {
        setSettings({ ...settings, ...newSettings })
        toast.success('Settings saved', {
          description: 'Your preferences have been updated (demo mode).',
        })
      }
      return
    }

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

    if (error) {
      toast.error('Failed to save settings', {
        description: error.message,
      })
      return
    }

    if (settings) {
      setSettings({ ...settings, ...newSettings })
      toast.success('Settings saved', {
        description: 'Your preferences have been updated.',
      })
    }
  }

  if (isLoading) {
    return <DashboardSkeleton />
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background">
        <Header 
          profile={profile} 
          onOpenSettings={() => setIsSettingsOpen(true)} 
        />

        <main className="p-4 md:p-6 max-w-7xl mx-auto space-y-6">
          {/* Price Ticker */}
          <section aria-label="Cryptocurrency prices">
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
              <ErrorBoundary>
                <PriceChart 
                  symbol={selectedSymbol} 
                  candles={candles} 
                  isLoading={candlesLoading}
                />
              </ErrorBoundary>
              <ErrorBoundary>
                <SignalPanel 
                  signals={signals} 
                  isLoading={signalsLoading}
                />
              </ErrorBoundary>
            </div>

            {/* Right Column - Risk & Insights */}
            <div className="space-y-6">
              <ErrorBoundary>
                <RiskGauge 
                  metrics={riskMetrics} 
                  isLoading={signalsLoading}
                />
              </ErrorBoundary>
              <ErrorBoundary>
                <MicrostructureDisplay 
                  data={microstructure} 
                  isLoading={microLoading}
                />
              </ErrorBoundary>
            </div>
          </div>

          {/* AI Insights - Full Width */}
          <section aria-label="AI market insights">
            <ErrorBoundary>
              <AIInsightCard 
                insights={insights} 
                isLoading={insightsLoading}
              />
            </ErrorBoundary>
          </section>
        </main>

        <SettingsModal 
          open={isSettingsOpen}
          onOpenChange={setIsSettingsOpen}
          settings={settings}
          onSave={handleSettingsSave}
        />
      </div>
    </ErrorBoundary>
  )
}
