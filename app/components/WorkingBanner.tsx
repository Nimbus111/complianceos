import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'

export default async function WorkingBanner() {
  const jar = await cookies()
  if (!jar.get('cos_org_return')) return null

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  let name = 'this location'
  if (user) {
    const { data: profile } = await supabase.from('profiles').select('org_id').eq('id', user.id).maybeSingle()
    if (profile?.org_id) {
      const { data: org } = await supabase.from('organizations').select('name').eq('id', profile.org_id).maybeSingle()
      if (org?.name) name = org.name
    }
  }

  return (
    <div style={{ background: '#0d2d5e', color: '#fff', padding: '10px 20px', display: 'flex', justifyContent: 'space-between', gap: '16px', alignItems: 'center', flexWrap: 'wrap' }}>
      <p style={{ margin: 0, fontSize: '13px' }}>You are working inside <strong>{name}</strong>. Records you add are saved to this location.</p>
      <form action="/api/enterprise/leave" method="post">
        <button style={{ background: '#fff', color: '#0d2d5e', border: 'none', borderRadius: '7px', padding: '6px 12px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}>Return to my account</button>
      </form>
    </div>
  )
}
