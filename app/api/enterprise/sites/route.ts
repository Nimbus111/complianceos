import { createClient } from '@/lib/supabase/server'
import { createLocation } from '@/lib/enterprise'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase.from('profiles').select('org_id').eq('id', user.id).single()
  const enterpriseOrgId = profile?.org_id
  if (!enterpriseOrgId) return NextResponse.json({ error: 'Open the organization before adding a location.' }, { status: 403 })
  const { data: org } = await supabase.from('organizations').select('org_type').eq('id', enterpriseOrgId).maybeSingle()
  if (org?.org_type !== 'enterprise') return NextResponse.json({ error: 'Open the organization before adding a location.' }, { status: 403 })

  const body = await request.json()
  const { data: sub } = await supabase.from('subscriptions').select('current_period_end').eq('org_id', enterpriseOrgId).maybeSingle()

  const result = await createLocation(supabase, {
    enterpriseOrgId,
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
