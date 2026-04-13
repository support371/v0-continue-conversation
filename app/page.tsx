import { redirect } from 'next/navigation'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'

export default async function HomePage() {
  // If Supabase is not configured, redirect to dashboard in demo mode
  if (!isSupabaseConfigured()) {
    redirect('/dashboard')
  }

  const supabase = await createClient()
  
  if (!supabase) {
    redirect('/dashboard')
  }

  const { data: { user } } = await supabase.auth.getUser()

  // Redirect based on auth status
  if (user) {
    redirect('/dashboard')
  } else {
    redirect('/auth/login')
  }
}
