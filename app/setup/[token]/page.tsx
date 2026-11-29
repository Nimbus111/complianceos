import { createClient } from '@/lib/supabase/server'
import SetupClient from './SetupClient'

export default async function SetupPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const supabase = await createClient()
  const { data: invite } = await supabase
    .from('invite_tokens')
    .select('token, role, accepted_at, expires_at, organizations(name)')
    .eq('token', token)
    .eq('role', 'enterprise_setup')
    .maybeSingle()

  const expired = !invite || invite.accepted_at || (invite.expires_at && new Date(invite.expires_at) < new Date())
  const org = invite?.organizations as { name?: string } | { name?: string }[] | null
  const orgName = Array.isArray(org) ? org[0]?.name : org?.name

  if (expired) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f0f4f8' }}>
        <div style={{ background: '#fff', borderRadius: '12px', padding: '40px', maxWidth: '420px', textAlign: 'center' }}>
          <h1 style={{ fontSize: '20px', color: '#0d2d5e' }}>This setup link is no longer active</h1>
          <p style={{ fontSize: '13px', color: '#4a6d8c' }}>Ask The Radiology Coach for a new link. Payment is not collected here.</p>
        </div>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f0f4f8', padding: '32px 16px' }}>
      <div style={{ background: '#fff', borderRadius: '12px', padding: '32px', width: '100%', maxWidth: '520px', boxShadow: '0 4px 24px rgba(0,0,0,.08)' }}>
        <p style={{ fontSize: '11px', fontWeight: '600', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#1a5fa8', marginTop: 0 }}>No payment on this page</p>
        <h1 style={{ fontSize: '22px', color: '#0d2d5e', marginBottom: '8px' }}>{orgName || 'Your organization'}</h1>
        <p style={{ fontSize: '13px', color: '#4a6d8c', lineHeight: 1.6 }}>Create your login and register the first location. You can add the other included locations after this.</p>
        <SetupClient token={token} />
      </div>
    </div>
  )
}
