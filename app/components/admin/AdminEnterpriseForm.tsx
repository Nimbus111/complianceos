'use client'
import { useState } from 'react'

export default function AdminEnterpriseForm({ enterprises }: { enterprises: { id: string, name: string, subscription_tier?: string | null }[] }) {
  const [form, setForm] = useState({ name: '', adminEmail: '', expiry: '', locationLimit: '3' })
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const [setupUrl, setSetupUrl] = useState('')
  const [orgId, setOrgId] = useState('')
  const [copied, setCopied] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus('loading')
    setSetupUrl('')
    const res = await fetch('/api/admin/enterprise', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form)
    })
    const data = await res.json()
    if (data.error) { setStatus('error'); setMessage(data.error); return }
    setStatus('success')
    setMessage(data.warning || 'Organization created. Send this link to the administrator. It does not ask for payment.')
    setSetupUrl(data.setupUrl || '')
    setOrgId(data.orgId || '')
    setForm({ name: '', adminEmail: '', expiry: '', locationLimit: '3' })
  }

  const copy = async () => {
    await navigator.clipboard.writeText(setupUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const openGroup = async () => {
    const res = await fetch('/api/enterprise/enter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetOrgId: orgId })
    })
    const data = await res.json()
    if (data.error) { setMessage(data.error); return }
    window.location.href = '/dashboard/enterprise'
  }

  const freshLink = async (id: string) => {
    const res = await fetch('/api/admin/enterprise', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orgId: id })
    })
    const data = await res.json()
    if (data.error) { setStatus('error'); setMessage(data.error); return }
    setStatus('success')
    setSetupUrl(data.setupUrl)
    setOrgId(id)
    setMessage('New setup link ready. The older link still works until it is used or expires.')
  }

  return (
    <div style={{ background: '#fff', border: '1px solid #dce8f5', borderRadius: '12px', overflow: 'hidden' }}>
      <div style={{ padding: '14px 20px', background: '#0d2d5e' }}>
        <p style={{ fontSize: '13px', fontWeight: '500', color: '#fff', margin: 0 }}>Create Enterprise Account</p>
        <p style={{ fontSize: '11px', color: '#8bb4d4', margin: '2px 0 0' }}>{enterprises.length} enterprise{enterprises.length !== 1 ? 's' : ''} active</p>
      </div>
      <form onSubmit={submit} style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div>
          <label style={{ fontSize: '11px', color: '#4a6d8c', fontWeight: '500', display: 'block', marginBottom: '4px' }}>Organization name</label>
          <input value={form.name} onChange={e => setForm({...form, name: e.target.value})} required placeholder="ABC Healthcare Group"
            style={{ width: '100%', padding: '8px 12px', border: '1px solid #c2ddf0', borderRadius: '7px', fontSize: '13px', fontFamily: 'Inter, system-ui, sans-serif', boxSizing: 'border-box' }} />
        </div>
        <div>
          <label style={{ fontSize: '11px', color: '#4a6d8c', fontWeight: '500', display: 'block', marginBottom: '4px' }}>Location limit, including the first site</label>
          <input value={form.locationLimit} onChange={e => setForm({...form, locationLimit: e.target.value})} required type="number" min={1}
            style={{ width: '100%', padding: '8px 12px', border: '1px solid #c2ddf0', borderRadius: '7px', fontSize: '13px', fontFamily: 'Inter, system-ui, sans-serif', boxSizing: 'border-box' }} />
        </div>
        <div>
          <label style={{ fontSize: '11px', color: '#4a6d8c', fontWeight: '500', display: 'block', marginBottom: '4px' }}>Administrator email, if they already have a login (optional)</label>
          <input value={form.adminEmail} onChange={e => setForm({...form, adminEmail: e.target.value})} type="email" placeholder="admin@company.com"
            style={{ width: '100%', padding: '8px 12px', border: '1px solid #c2ddf0', borderRadius: '7px', fontSize: '13px', fontFamily: 'Inter, system-ui, sans-serif', boxSizing: 'border-box' }} />
        </div>
        <div>
          <label style={{ fontSize: '11px', color: '#4a6d8c', fontWeight: '500', display: 'block', marginBottom: '4px' }}>Access expiry date</label>
          <input value={form.expiry} onChange={e => setForm({...form, expiry: e.target.value})} required type="date"
            style={{ width: '100%', padding: '8px 12px', border: '1px solid #c2ddf0', borderRadius: '7px', fontSize: '13px', fontFamily: 'Inter, system-ui, sans-serif', boxSizing: 'border-box' }} />
        </div>
        {message && <p style={{ fontSize: '12px', color: status === 'success' ? '#2d6a4f' : '#931621', margin: 0 }}>{message}</p>}
        {setupUrl && (
          <div style={{ background: '#f4f7fb', border: '1px solid #dce8f5', borderRadius: '8px', padding: '10px 12px' }}>
            <p style={{ fontSize: '11px', color: '#4a6d8c', margin: '0 0 6px' }}>Setup link</p>
            <p style={{ fontSize: '12px', color: '#0d2d5e', wordBreak: 'break-all', margin: '0 0 8px' }}>{setupUrl}</p>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" onClick={copy} style={{ background: '#fff', color: '#0d2d5e', border: '1px solid #c2ddf0', borderRadius: '7px', padding: '6px 10px', fontSize: '12px', cursor: 'pointer' }}>{copied ? 'Copied' : 'Copy link'}</button>
              {orgId && <button type="button" onClick={openGroup} style={{ background: '#0d2d5e', color: '#fff', border: 'none', borderRadius: '7px', padding: '6px 10px', fontSize: '12px', cursor: 'pointer' }}>Work in this organization</button>}
            </div>
          </div>
        )}
        <button type="submit" disabled={status === 'loading'}
          style={{ background: '#0d2d5e', color: '#fff', border: 'none', borderRadius: '7px', padding: '9px 16px', fontSize: '13px', fontWeight: '500', cursor: 'pointer', fontFamily: 'Inter, system-ui, sans-serif' }}>
          {status === 'loading' ? 'Creating...' : 'Create enterprise account'}
        </button>
        {enterprises.length > 0 && (
          <div style={{ borderTop: '1px solid #eef3fb', paddingTop: '12px' }}>
            <p style={{ fontSize: '11px', color: '#4a6d8c', margin: '0 0 8px' }}>Existing organizations</p>
            {enterprises.map(ent => (
              <div key={ent.id} style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontSize: '12px', color: '#0d2d5e' }}>{ent.name}</span>
                <button type="button" onClick={() => freshLink(ent.id)} style={{ background: 'none', border: 'none', color: '#1a5fa8', fontSize: '12px', cursor: 'pointer' }}>New setup link</button>
              </div>
            ))}
          </div>
        )}
      </form>
    </div>
  )
}
