import { createClient } from '@/lib/supabase/server'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase.from('profiles').select('org_id, role').eq('id', user.id).single()
  if (!profile?.org_id) return NextResponse.json({ error: 'No account organization.' }, { status: 400 })

  const { targetOrgId } = await request.json()
  const isPlatformAdmin = profile.role === 'admin'

  const { data: target } = await supabase.from('organizations').select('id, org_type').eq('id', targetOrgId).maybeSingle()
  if (!target) return NextResponse.json({ error: 'Location not found.' }, { status: 404 })

  if (!isPlatformAdmin) {
    const { data: owned } = await supabase
      .from('enterprise_sites')
      .select('site_org_id')
      .eq('enterprise_org_id', profile.org_id)
      .eq('site_org_id', targetOrgId)
      .maybeSingle()
    const sameEnterprise = targetOrgId === profile.org_id && target.org_type === 'enterprise'
    if (!owned && !sameEnterprise) return NextResponse.json({ error: 'That location is not in your organization.' }, { status: 403 })
  }

  const jar = await cookies()
  if (!jar.get('cos_org_return')) {
    jar.set('cos_org_return', profile.org_id, { httpOnly: true, path: '/', sameSite: 'lax', maxAge: 60 * 60 * 24 * 30 })
  }

  const { error } = await supabase.from('profiles').update({ org_id: targetOrgId, onboarding_completed: true }).eq('id', user.id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  await supabase.from('memberships').upsert({
    org_id: targetOrgId,
    user_id: user.id,
    role: 'Admin',
  }, { onConflict: 'org_id, user_id' })

  return NextResponse.json({ status: 'entered', orgType: target.org_type })
}
