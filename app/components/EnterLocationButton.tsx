'use client'
import { useState } from 'react'

export default function EnterLocationButton({ targetOrgId, label, destination }: { targetOrgId: string, label: string, destination: string }) {
  const [error, setError] = useState('')

  const enter = async () => {
    setError('')
    const res = await fetch('/api/enterprise/enter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetOrgId })
    })
    const data = await res.json()
    if (data.error) { setError(data.error); return }
    window.location.href = destination
  }

  return (
    <span>
      <button onClick={enter} style={{ background: 'none', border: 'none', padding: 0, fontSize: '12px', fontWeight: '600', color: '#1a5fa8', cursor: 'pointer' }}>{label}</button>
      {error && <span style={{ display: 'block', fontSize: '11px', color: '#931621' }}>{error}</span>}
    </span>
  )
}
