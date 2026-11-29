'use client'
import { useState } from 'react'
import { FACILITY_TYPES, MODALITIES, US_STATES } from '@/lib/facility-options'

const field = { width: '100%', padding: '8px 12px', border: '1px solid #c2ddf0', borderRadius: '7px', fontSize: '13px', fontFamily: 'Inter, system-ui, sans-serif', boxSizing: 'border-box' as const }

export default function AddLocationForm({ remaining }: { remaining: number | null }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [state, setState] = useState('')
  const [facilityType, setFacilityType] = useState('')
  const [modalities, setModalities] = useState<string[]>([])
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  if (remaining !== null && remaining <= 0) return null

  const toggle = (item: string) => setModalities(list => list.includes(item) ? list.filter(x => x !== item) : [...list, item])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus('saving')
    setError('')
    const res = await fetch('/api/enterprise/sites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, state, facilityType, modalities })
    })
    const data = await res.json()
    if (data.error) { setStatus(''); setError(data.error); return }
    window.location.reload()
  }

  if (!open) return (
    <button onClick={() => setOpen(true)} style={{ background: '#0d2d5e', color: '#fff', border: 'none', borderRadius: '8px', padding: '10px 16px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}>
      {remaining === null ? 'Add a location' : `Add a location (${remaining} remaining)`}
    </button>
  )

  return (
    <form onSubmit={submit} style={{ background: '#fff', border: '1px solid #dce8f5', borderRadius: '12px', padding: '18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <p style={{ margin: 0, fontSize: '15px', fontWeight: '600', color: '#0d2d5e' }}>Add a location</p>
      <input required placeholder="Location name" value={name} onChange={e => setName(e.target.value)} style={field} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
        <select required value={state} onChange={e => setState(e.target.value)} style={field}>
          <option value="">State...</option>
          {US_STATES.map(item => <option key={item}>{item}</option>)}
        </select>
        <select required value={facilityType} onChange={e => setFacilityType(e.target.value)} style={field}>
          <option value="">Facility type...</option>
          {FACILITY_TYPES.map(item => <option key={item}>{item}</option>)}
        </select>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
        {MODALITIES.map(item => (
          <button type="button" key={item} onClick={() => toggle(item)}
            style={{ fontSize: '11px', padding: '3px 10px', borderRadius: '20px', border: `1px solid ${modalities.includes(item) ? '#0d2d5e' : '#c2ddf0'}`, background: modalities.includes(item) ? '#0d2d5e' : '#fff', color: modalities.includes(item) ? '#fff' : '#4a6d8c', cursor: 'pointer' }}>
            {item}
          </button>
        ))}
      </div>
      {error && <p style={{ color: '#931621', fontSize: '12px', margin: 0 }}>{error}</p>}
      <div style={{ display: 'flex', gap: '8px' }}>
        <button disabled={status === 'saving'} style={{ background: '#0d2d5e', color: '#fff', border: 'none', borderRadius: '7px', padding: '8px 14px', fontSize: '13px', cursor: 'pointer' }}>{status === 'saving' ? 'Adding...' : 'Add location'}</button>
        <button type="button" onClick={() => setOpen(false)} style={{ background: 'none', border: 'none', color: '#4a6d8c', fontSize: '13px', cursor: 'pointer' }}>Cancel</button>
      </div>
    </form>
  )
}
