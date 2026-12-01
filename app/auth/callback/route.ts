import { createClient } from '@/lib/supabase/server'
import { analytics } from '@heycatch/sdk'
import { NextResponse } from 'next/server'

analytics.init({ projectKey: 'hck_pk_mzwpNJAHBJ-WQxks1_W6oCqG45ARV3bX' })

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const type = searchParams.get('type')

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      if (type === 'reset') {
        return NextResponse.redirect(`${origin}/reset-password`)
      }
      const { data: { user } } = await supabase.auth.getUser()
      if (user && type !== 'reset') {
        await analytics.setIdentity(user.id, user.email ? { email: user.email } : {})
        await analytics.trackEvent('signup_completed', {}, { userId: user.id, request })
      }
      const accountType = user?.user_metadata?.account_type || 'facility'
      const refCode = user?.user_metadata?.referral_code || ''
      const redirectUrl = accountType === 'service_provider'
        ? `${origin}/onboarding/sp`
        : `${origin}/onboarding${refCode ? `?ref=${refCode}` : ''}`
      return NextResponse.redirect(redirectUrl)
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_error`)
}