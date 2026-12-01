'use client'
import { useState } from 'react'
import { analytics } from '@heycatch/sdk'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { FACILITY_TYPES, MODALITIES, US_STATES } from '@/lib/facility-options'

const field = { width: '100%', padding: '9px 12px', border: '1px solid #c2ddf0', borderRadius: '7px', fontSize: '13px', fontFamily: 'Inter, system-ui, sans-serif', boxSizing: 'border-box' as const }

export default function SetupClient({ token }: { token: string }) {
  const [mode, setMode] = useState<'signup' | 'login'>('signup')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [state, setState] = useState('')
  const [facilityType, setFacilityType] = useState('')
  const [modalities, setModalities] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()
  const supabase = createClient()

  const toggle = (item: string) => setModalities(list => list.includes(item) ? list.filter(x => x !== item) : [...list, item])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    const auth = mode === 'signup'
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password })

    if (auth.error) { setError(auth.error.message); setLoading(false); return }
    if (!auth.data.session) {
      setError('Check your email to confirm the account, then return to this page and choose Log in.')
      setLoading(false)
      return
    }
    if (auth.data.user) {
      analytics.setIdentity(auth.data.user.id, auth.data.user.email ? { email: auth.data.user.email } : {})
      if (mode === 'signup') analytics.trackEvent('signup_completed')
    }

    const res = await fetch('/api/enterprise/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, name, state, facilityType, modalities })
    })
    const data = await res.json()
    if (data.error) { setError(data.error); setLoading(false); return }
    router.push('/dashboard/enterprise')
  }

  return (
    <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <div style={{ display: 'flex', gap: '8px' }}>
        {(['signup', 'login'] as const).map(item => (
          <button key={item} type="button" onClick={() => setMode(item)}
            style={{ flex: 1, padding: '8px', borderRadius: '7px', border: `1px solid ${mode === item ? '#0d2d5e' : '#c2ddf0'}`, background: mode === item ? '#0d2d5e' : '#fff', color: mode === item ? '#fff' : '#4a6d8c', fontSize: '13px', cursor: 'pointer' }}>
            {item === 'signup' ? 'Create login' : 'I already have a login'}
          </button>
        ))}
      </div>
      <input required type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} style={field} />
      <input required type="password" minLength={6} placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} style={field} />
      <p style={{ margin: '4px 0 0', fontSize: '12px', fontWeight: '600', color: '#0d2d5e' }}>First location</p>
      <input required placeholder="Location name" value={name} onChange={e => setName(e.target.value)} style={field} />
      <select required value={state} onChange={e => setState(e.target.value)} style={field}>
        <option value="">State...</option>
        {US_STATES.map(item => <option key={item}>{item}</option>)}
      </select>
      <select required value={facilityType} onChange={e => setFacilityType(e.target.value)} style={field}>
        <option value="">Facility type...</option>
        {FACILITY_TYPES.map(item => <option key={item}>{item}</option>)}
      </select>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
        {MODALITIES.map(item => (
          <button type="button" key={item} onClick={() => toggle(item)}
            style={{ fontSize: '11px', padding: '3px 10px', borderRadius: '20px', border: `1px solid ${modalities.includes(item) ? '#0d2d5e' : '#c2ddf0'}`, background: modalities.includes(item) ? '#0d2d5e' : '#fff', color: modalities.includes(item) ? '#fff' : '#4a6d8c', cursor: 'pointer' }}>
            {item}
          </button>
        ))}
      </div>
      {error && <p style={{ color: '#931621', fontSize: '12px', margin: 0 }}>{error}</p>}
      <button disabled={loading} style={{ background: '#0d2d5e', color: '#fff', border: 'none', borderRadius: '8px', padding: '11px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}>
        {loading ? 'Please wait...' : 'Create the first location'}
      </button>
    </form>
  )
}
