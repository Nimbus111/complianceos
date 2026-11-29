import { createClient } from '@/lib/supabase/server'
import { createClient as createAdmin } from '@supabase/supabase-js'
import { createLocation } from '@/lib/enterprise'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Create the login first, then submit the location.' }, { status: 401 })

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: 'Server is missing the database key for new accounts.' }, { status: 500 })
  }

  const admin = createAdmin(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY)
  const body = await request.json()

  const { data: invite } = await admin.from('invite_tokens').select('*').eq('token', body.token).maybeSingle()
  if (!invite || invite.role !== 'enterprise_setup') return NextResponse.json({ error: 'This setup link is not valid.' }, { status: 400 })
  if (invite.accepted_at || invite.used_at) return NextResponse.json({ error: 'This setup link has already been used.' }, { status: 400 })
  if (invite.expires_at && new Date(invite.expires_at) < new Date()) return NextResponse.json({ error: 'This setup link has expired.' }, { status: 400 })

  const { data: sub } = await admin.from('subscriptions').select('current_period_end').eq('org_id', invite.org_id).maybeSingle()

  const result = await createLocation(admin, {
    enterpriseOrgId: invite.org_id,
    name: body.name,
    state: body.state,
    facilityType: body.facilityType,
    modalities: body.modalities || [],
    expiry: sub?.current_period_end,
  })
  if (result.error) return NextResponse.json({ error: result.error }, { status: 400 })

  const { error: profileError } = await admin.from('profiles').upsert({
    id: user.id,
    org_id: invite.org_id,
    onboarding_completed: true,
  }, { onConflict: 'id' })
  if (profileError) return NextResponse.json({ error: profileError.message }, { status: 500 })

  await admin.from('memberships').upsert({
    org_id: invite.org_id,
    user_id: user.id,
    role: 'Admin',
  }, { onConflict: 'org_id, user_id' })

  await admin.from('invite_tokens').update({
    accepted_at: new Date().toISOString(),
    used_at: new Date().toISOString(),
  }).eq('token', body.token)

  return NextResponse.json({ status: 'ready' })
}
