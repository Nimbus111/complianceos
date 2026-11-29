import { createClient } from '@/lib/supabase/server'
import { createLocation } from '@/lib/enterprise'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'admin') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const { data: sub } = await supabase
    .from('subscriptions')
    .select('current_period_end')
    .eq('org_id', body.enterpriseId)
    .maybeSingle()

  const result = await createLocation(supabase, {
    enterpriseOrgId: body.enterpriseId,
    name: body.name,
    state: body.state,
    facilityType: body.facilityType,
    modalities: body.modalities || [],
    siteLabel: body.siteLabel,
    expiry: sub?.current_period_end,
  })

  if (result.error) return NextResponse.json({ error: result.error }, { status: 400 })
  return NextResponse.json({ status: 'created', orgId: result.orgId })
}
