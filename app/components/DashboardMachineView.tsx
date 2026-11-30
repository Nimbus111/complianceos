'use client'
import { useState } from 'react'
import FeatureCards from './FeatureCards'
import type { CardGuideView } from '@/lib/guide'

const MACHINE_CARDS = ['Equipment & Safety', 'Equipment QA', 'Technique Charts']
const MACHINE_ROUTES: Record<string, string> = {
  'Equipment & Safety': '/dashboard/equipment',
  'Equipment QA': '/dashboard/equipment-qa',
  'Technique Charts': '/dashboard/technique-charts',
}

interface Machine {
  id: string
  manufacturer: string | null
  model: string | null
  type: string | null
}

interface Props {
  equipment: Machine[]
  features: any[]
  activityMap: Record<string, boolean>
  guides?: Record<string, CardGuideView>
  machineLimit?: number
}

export default function DashboardMachineView({ equipment, features, activityMap, guides, machineLimit }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [addingMachine, setAddingMachine] = useState(false)
  const xrayMachines = equipment.filter((e: any) => !e.device_type || e.device_type === 'x-ray_machine')
  const atLimit = xrayMachines.length >= (machineLimit || 3)

  const handleAddMachine = async () => {
    if (!confirm('Add an additional machine for $25/month? This will be billed to your current subscription immediately.')) return
    setAddingMachine(true)
    const res = await fetch('/api/machines/add-addon', { method: 'POST' })
    const data = await res.json()
    if (data.error) {
      alert(`Could not add machine: ${data.error}`)
    } else {
      window.location.href = '/dashboard/equipment'
    }
    setAddingMachine(false)
  }
  const selectedMachine = equipment.find(e => e.id === selectedId)

  const activeFeatures = features.map(f => {
    if (selectedId && MACHINE_CARDS.includes(f.name)) {
      return { ...f, href: `${MACHINE_ROUTES[f.name] || f.href}?machine=${selectedId}` }
    }
    return f
  })

  return (
    <div>
      {equipment.length > 0 && (
        <div style={{ marginBottom: '20px', fontFamily: 'Inter, system-ui, sans-serif' }}>
          {/* Tab bar */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <button onClick={() => setSelectedId(null)}
              style={{ fontSize: '12px', fontWeight: '500', padding: '6px 14px', borderRadius: '20px', border: `1px solid ${!selectedId ? '#0d2d5e' : '#c2ddf0'}`, background: !selectedId ? '#0d2d5e' : '#fff', color: !selectedId ? '#fff' : '#4a6d8c', cursor: 'pointer', fontFamily: 'Inter, system-ui, sans-serif', display: 'flex', alignItems: 'center', gap: '5px' }}>
              🖥️ All Machines
            </button>

            {xrayMachines.map(m => {
              const label = [m.manufacturer, m.model].filter(Boolean).join(' — ') || m.type || 'Machine'
              const isSelected = selectedId === m.id
              return (
                <button key={m.id} onClick={() => setSelectedId(m.id)}
                  style={{ fontSize: '12px', fontWeight: '500', padding: '6px 14px', borderRadius: '20px', border: `1px solid ${isSelected ? '#1a5fa8' : '#c2ddf0'}`, background: isSelected ? '#1a5fa8' : '#f0f4f8', color: isSelected ? '#fff' : '#0d2d5e', cursor: 'pointer', fontFamily: 'Inter, system-ui, sans-serif' }}>
                  {label}
                </button>
              )
            })}

            {atLimit ? (
              <button onClick={handleAddMachine} disabled={addingMachine}
              style={{ fontSize: '12px', fontWeight: '500', padding: '6px 14px', borderRadius: '20px', border: '1px dashed #1a5fa8', background: '#e8f3fb', color: '#1a5fa8', cursor: 'pointer', fontFamily: 'Inter, system-ui, sans-serif' }}>
              {addingMachine ? 'Adding...' : '+ Add Machine ($25/mo)'}
            </button>
            ) : (
              <a href="/dashboard/equipment"
                style={{ fontSize: '12px', fontWeight: '500', padding: '6px 14px', borderRadius: '20px', border: '1px dashed #1a5fa8', background: '#fff', color: '#1a5fa8', textDecoration: 'none', fontFamily: 'Inter, system-ui, sans-serif' }}>
                + Add Machine
              </a>
            )}
          </div>

          {/* Machine context banner */}
          {selectedMachine && (
            <div style={{ marginTop: '10px', padding: '9px 14px', borderRadius: '8px', background: '#e8f3fb', border: '1px solid #c2ddf0', fontSize: '12px', color: '#0d2d5e', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ fontWeight: '500' }}>
                📋 Viewing: {[selectedMachine.manufacturer, selectedMachine.model].filter(Boolean).join(' ')}
              </span>
              <span style={{ color: '#4a6d8c' }}>
                Equipment &amp; Safety, QA, and Technique Charts are filtered to this machine.
              </span>
              <button onClick={() => setSelectedId(null)}
                style={{ fontSize: '11px', color: '#4a6d8c', background: 'none', border: 'none', cursor: 'pointer', marginLeft: 'auto', fontFamily: 'Inter, system-ui, sans-serif' }}>
                View all →
              </button>
            </div>
          )}
        </div>
      )}

      <FeatureCards features={activeFeatures} activityMap={activityMap} guides={guides} />
    </div>
  )
}