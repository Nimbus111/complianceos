import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { GUIDE_ACTIVITY_PREFIX, isGuideCard } from '@/lib/guide'

const DECISIONS = new Set(['forego', 'dismiss', 'delay', 'opened', 'restore'])

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase.from('profiles').select('org_id').eq('id', user.id).single()
  if (!profile?.org_id) return NextResponse.json({ error: 'No organization' }, { status: 400 })

  const body = await request.json()
  const card = String(body.card || '')
  const decision = String(body.decision || '')
  if (!isGuideCard(card) || !DECISIONS.has(decision)) {
    return NextResponse.json({ error: 'Choose a section and what to do with it.' }, { status: 400 })
  }

  let period = decision
  if (decision === 'delay') {
    const until = String(body.until || '')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(until)) {
      return NextResponse.json({ error: 'Choose a reminder date.' }, { status: 400 })
    }
    period = `delay:${until}`
  }

  const activityType = `${GUIDE_ACTIVITY_PREFIX}${card}`
  await supabase.from('site_activity_completions').delete().eq('org_id', profile.org_id).eq('activity_type', activityType)

  if (decision === 'restore') return NextResponse.json({ status: 'ok' })

  const { error } = await supabase.from('site_activity_completions').upsert({
    org_id: profile.org_id,
    activity_type: activityType,
    period,
    completed_by: user.id,
  }, { onConflict: 'org_id,activity_type,period' })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ status: 'ok' })
}
