import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export default async function HomePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Redirect based on auth status
  if (user) {
    redirect('/dashboard')
  } else {
    redirect('/auth/login')
  }
}
