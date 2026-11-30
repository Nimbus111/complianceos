import { createClient } from '@/lib/supabase/server'
import { createClient as createAdmin } from '@supabase/supabase-js'
import { locationNote } from '@/lib/enterprise'
import { NextResponse } from 'next/server'

async function requireAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { supabase, user: null, error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'admin') return { supabase, user, error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
  return { supabase, user, error: null }
}

function getAdmin() {
  return createAdmin(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
}

async function setupLink(supabase: ReturnType<typeof getAdmin>, orgId: string, email: string, userId: string, origin: string) {
  const { data: invite, error } = await supabase.from('invite_tokens').insert({
    org_id: orgId,
    email: email || `setup+${orgId.slice(0, 8)}@theradiologycoach.com`,
    role: 'enterprise_setup',
    created_by: userId,
    expires_at: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toISOString(),
  }).select('token').single()
  if (error || !invite) return { error: error?.message || 'Could not create the setup link.' }
  return { setupUrl: `${origin}/setup/${invite.token}` }
}

export async function POST(request: Request) {
  const { supabase, user, error } = await requireAdmin()
  if (error || !user) return error

  // Admin verified above; do the writes with the service-role client so RLS on
  // organizations/subscriptions/invite_tokens doesn't block creating a new org.
  const db = getAdmin()

  const body = await request.json()
  const origin = new URL(request.url).origin

  if (body.orgId && !body.name) {
    const link = await setupLink(db, body.orgId, body.adminEmail || '', user.id, origin)
    if (link.error) return NextResponse.json({ error: link.error }, { status: 500 })
    return NextResponse.json(link)
  }

  const limit = Number(body.locationLimit)
  if (!Number.isInteger(limit) || limit < 1) {
    return NextResponse.json({ error: 'Enter how many locations this organization may have.' }, { status: 400 })
  }

  const { data: org, error: orgErr } = await db
    .from('organizations')
    .insert({ name: body.name, org_type: 'enterprise', subscription_tier: 'free', notes: locationNote(limit) })
    .select('id')
    .single()

  if (orgErr || !org) return NextResponse.json({ error: orgErr?.message || 'Could not create the organization.' }, { status: 500 })

  const { error: subErr } = await db.from('subscriptions').insert({
    org_id: org.id,
    stripe_customer_id: 'complimentary',
    stripe_subscription_id: `complimentary_${org.id.slice(0, 8)}`,
    status: 'active',
    current_period_end: body.expiry,
  })
  if (subErr) return NextResponse.json({ error: subErr.message }, { status: 500 })

  if (body.adminEmail) {
    await supabase.rpc('assign_user_to_org', { p_email: body.adminEmail, p_org_id: org.id })
  }

  const link = await setupLink(db, org.id, body.adminEmail || '', user.id, origin)
  if (link.error) {
    return NextResponse.json({ status: 'partial', orgId: org.id, warning: `Organization created, but the setup link failed: ${link.error}` })
  }

  return NextResponse.json({ status: 'created', orgId: org.id, setupUrl: link.setupUrl, locationLimit: limit })
}
