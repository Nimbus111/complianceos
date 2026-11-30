'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import type { CardGuideView } from '@/lib/guide'

const info: Record<string, string> = {
  'State Compliance Guide': 'Shows all x-ray requirements for your state, facility type, and modalities — including federal rules and EPE alerts.',
  'Equipment & Safety': 'Track x-ray devices with service contacts, lead protection garments with a shared vendor, and dosimetry badges.',
  'Equipment QA': 'Set manufacturer-recommended QA procedures and schedules per device. Tracks overdue items.',
  'X-ray Operators': 'Store credentials, certifications, safety training, and CEU certificates for each operator.',
  'Document Repository': 'Upload and organize your compliance documents by category with expiry tracking.',
  'RSP Builder': 'Generate your Radiation Protection Program. Required in most states. AI-assisted drafting.',
  'Compliance Calendar': 'Renewal dates, QA schedules, and inspection deadlines in one view.',
  'Inspector Report': 'Printable compliance summary showing your current Required Actions score.',
  'Technique Charts': 'Download The Last Technique Chart You\'ll Ever Need plus guidance on building your own.',
  'Keys to Success': '21-step compliance checklist with video guidance from The Radiology Coach.',
  'AI Assistant': 'Ask any compliance question. Answers are state-specific and facility-aware.',
  'State Documents': 'Official forms, applications, and regulatory documents from your state agency.',
  'Video Training': 'Expert tutorial videos from The Radiology Coach covering compliance essentials.',
  'Preferred Partners': 'PACS storage, radiology reading services, and equipment compliance partners.',
  'Account Settings': 'Update facility info, dealer contact, team members, and subscription.',
}

interface Feature { name: string; desc: string; border: string; href?: string; section?: string }

const STATUS_LABEL: Record<string, string> = {
  not_started: 'Not started',
  in_progress: 'In progress',
  done: 'Done',
  forego: 'Not for this clinic',
  dismissed: 'Set aside',
  delayed: 'Reminder set',
}

function statusColors(display: string) {
  if (display === 'done') return { bg: '#edfaf3', color: '#2d6a4f', border: '#b8e8cc' }
  if (display === 'in_progress') return { bg: '#e8f3fb', color: '#1a5fa8', border: '#c2ddf0' }
  if (display === 'forego' || display === 'dismissed' || display === 'delayed') return { bg: '#f4f7fb', color: '#4a6d8c', border: '#dce8f5' }
  return { bg: '#fff6e8', color: '#9a3510', border: '#f0d4a0' }
}

function plusDays(days: number) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return date.toISOString().slice(0, 10)
}

const choiceBtn: React.CSSProperties = {
  textAlign: 'left',
  background: '#f4f7fb',
  border: '1px solid #dce8f5',
  borderRadius: '8px',
  padding: '6px 10px',
  color: '#0d2d5e',
  fontSize: '12px',
  cursor: 'pointer',
  fontFamily: 'inherit',
}

export default function FeatureCards({ features, activityMap = {}, guides = {} }: {
  features: Feature[]
  activityMap?: Record<string, boolean>
  guides?: Record<string, CardGuideView>
}) {
  const router = useRouter()
  const [activeInfo, setActiveInfo] = useState<string | null>(null)
  const [menuFor, setMenuFor] = useState<string | null>(null)
  const [showTips, setShowTips] = useState(true)
  const [dense, setDense] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const guideFor = (name: string) => guides[name]

  const choose = async (name: string, decision: 'forego' | 'dismiss' | 'delay' | 'restore' | 'opened', until?: string) => {
    const res = await fetch('/api/guide', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ card: name, decision, until }),
    })
    const data = await res.json()
    if (!res.ok) {
      alert(data.error || 'Could not save that choice')
      return false
    }
    setMenuFor(null)
    router.refresh()
    return true
  }

  useEffect(() => {
    setShowTips(localStorage.getItem('tips_hidden') !== 'true')
    setDense(localStorage.getItem('cards_dense') === 'true')
  }, [])

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setActiveInfo(null)
        setMenuFor(null)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const toggleTips = () => {
    const next = !showTips
    setShowTips(next)
    localStorage.setItem('tips_hidden', String(!next))
    if (!next) setActiveInfo(null)
  }

  const toggleDense = () => {
    const next = !dense
    setDense(next)
    localStorage.setItem('cards_dense', String(next))
  }

  const saveScroll = () => sessionStorage.setItem('dashScrollY', String(window.scrollY))

  const SECTION_ORDER = [
    'Compliance Essentials',
    'Equipment & Maintenance',
    'Records & Documents',
    'Compliance Toolkit',
    'Education & Training',
    'Practice & Support'
  ]

  const SECTION_META: Record<string, { icon: string; color: string }> = {
    'Compliance Essentials':  { icon: '✓', color: '#1a5fa8' },
    'Equipment & Maintenance': { icon: '🔧', color: '#2d6a4f' },
    'Records & Documents':    { icon: '📁', color: '#0d2d5e' },
    'Compliance Toolkit':     { icon: '🛠️', color: '#9a3510' },
    'Education & Training':   { icon: '📚', color: '#6b46c1' },
    'Practice & Support':     { icon: '⚙️', color: '#4a6d8c' },
  }

  const grouped = SECTION_ORDER.reduce((acc, section) => {
    acc[section] = features.filter((f: any) => f.section === section)
    return acc
  }, {} as Record<string, typeof features>)

  return (
    <div ref={containerRef}>
      {/* Header row */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
        <button onClick={toggleDense}
          style={{ display: 'flex', alignItems: 'center', gap: '5px', height: '28px', padding: '0 10px', background: dense ? '#0d2d5e' : '#fff', border: `1px solid ${dense ? '#0d2d5e' : '#c2ddf0'}`, borderRadius: '7px', fontSize: '11px', fontWeight: '500', color: dense ? '#fff' : '#4a6d8c', cursor: 'pointer', fontFamily: 'Inter, system-ui, sans-serif' }}>
          {dense ? '⊞ Full view' : '⊟ Compact'}
        </button>
        <button onClick={toggleTips}
          style={{ height: '28px', padding: '0 10px', background: '#fff', border: '1px solid #c2ddf0', borderRadius: '7px', fontSize: '11px', fontWeight: '500', color: '#4a6d8c', cursor: 'pointer', fontFamily: 'Inter, system-ui, sans-serif' }}>
          {showTips ? 'Hide tips' : 'Show tips'}
        </button>
      </div>

      {/* ── COMPACT VIEW ── */}
      {dense && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '7px' }}>
          {features.map(f => {
            const guide = guideFor(f.name)
            const isActive = guide ? guide.display === 'done' || guide.display === 'in_progress' : (activityMap[f.name] || false)
            const card = (
              <div style={{
                height: '52px', padding: '0 13px', display: 'flex', alignItems: 'center', gap: '9px',
                background: isActive ? '#f8fffe' : '#fff',
                border: `1px solid ${isActive ? '#40916c' : f.border}`,
                borderLeft: `3px solid ${isActive ? '#40916c' : f.border}`,
                borderRadius: '9px', cursor: f.href ? 'pointer' : 'default',
                transition: 'border-color .15s',
              }}>
                <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: isActive ? '#40916c' : '#dce8f5', flexShrink: 0 }} />
                <span style={{ fontSize: '12px', fontWeight: '500', color: '#0d2d5e', lineHeight: '1.35', flex: 1 }}>{f.name}</span>
                {!f.href && <span style={{ fontSize: '10px', color: '#a8a39c', flexShrink: 0 }}>soon</span>}
                {f.href && isActive && <span style={{ fontSize: '10px', color: '#40916c', flexShrink: 0 }}>●</span>}
              </div>
            )
            return f.href ? (
              <a key={f.name} href={f.href} style={{ textDecoration: 'none' }} onClick={saveScroll}>{card}</a>
            ) : (
              <div key={f.name}>{card}</div>
            )
          })}
        </div>
      )}

      {/* ── FULL VIEW ── */}
      {!dense && (
        <div>
          {SECTION_ORDER.map(sectionName => {
            const sectionFeatures = grouped[sectionName]
            if (!sectionFeatures?.length) return null
            const meta = SECTION_META[sectionName]
            return (
              <div key={sectionName} style={{ marginBottom: '32px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
                  <span style={{ fontSize: '13px' }}>{meta.icon}</span>
                  <h3 style={{ fontSize: '11px', fontWeight: '700', color: meta.color, textTransform: 'uppercase', letterSpacing: '.1em', margin: 0 }}>
                    {sectionName}
                  </h3>
                  <div style={{ flex: 1, height: '1px', background: '#e8f0f8' }} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
                  {sectionFeatures.map((f: any) => {
            const guide = guideFor(f.name)
            const isActive = guide ? guide.display === 'done' || guide.display === 'in_progress' : (activityMap[f.name] || false)
            const desc = info[f.name]
            const isOpen = activeInfo === f.name
            const menuOpen = menuFor === f.name
            const pill = guide ? statusColors(guide.display) : null
            const openCard = async () => {
              saveScroll()
              if (guide && guide.track === 'review' && guide.display !== 'done' && !guide.parked) {
                const saved = await choose(f.name, 'opened')
                if (!saved) return
              }
              window.location.href = f.href
            }

            return (
              <div key={f.name} style={{ position: 'relative' }}>
                {f.href ? (
                    <div style={{ background: isActive ? '#f8fffe' : '#fff', border: `1px solid ${guide?.parked ? '#dce8f5' : isActive ? '#40916c' : f.border}`, borderRadius: '12px', padding: '20px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
                        <p style={{ fontSize: '13px', fontWeight: '500', color: '#0d2d5e', margin: 0, paddingRight: '8px' }}>{f.name}</p>
                        {desc && showTips && (
                          <button
                            onClick={() => setActiveInfo(isOpen ? null : f.name)}
                            style={{ width: '20px', height: '20px', borderRadius: '50%', background: isOpen ? '#0d2d5e' : '#e8f3fb', border: '1px solid #c2ddf0', color: isOpen ? '#fff' : '#4a6d8c', fontSize: '11px', fontWeight: '500', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, lineHeight: 1 }}>
                            i
                          </button>
                        )}
                      </div>
                      <p style={{ fontSize: '12px', color: '#827d76', lineHeight: '1.55', marginBottom: '14px' }}>{guide?.note || f.desc}</p>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                        <button onClick={openCard}
                          style={{ background: isActive ? '#edfaf3' : '#e8f3fb', color: isActive ? '#2d6a4f' : '#0d2d5e', fontSize: '11px', fontWeight: '500', padding: '3px 10px', borderRadius: '20px', border: `1px solid ${isActive ? '#b8e8cc' : '#c2ddf0'}`, cursor: 'pointer', fontFamily: 'inherit' }}>
                          {guide?.action || 'Open'} →
                        </button>
                        {pill && (
                          <span style={{ fontSize: '10px', fontWeight: '500', color: pill.color, background: pill.bg, border: `1px solid ${pill.border}`, borderRadius: '20px', padding: '2px 8px' }}>
                            {guide?.display === 'delayed' && guide.until ? `Remind ${guide.until}` : STATUS_LABEL[guide?.display || 'not_started']}
                          </span>
                        )}
                      </div>
                      {guide && guide.display !== 'done' && (
                        <div style={{ marginTop: '10px' }}>
                          {guide.parked ? (
                            <button onClick={() => choose(f.name, 'restore')}
                              style={{ background: 'none', border: 'none', padding: 0, color: '#1a5fa8', fontSize: '12px', cursor: 'pointer', fontFamily: 'inherit' }}>
                              Bring this back
                            </button>
                          ) : (
                            <button onClick={() => setMenuFor(menuOpen ? null : f.name)}
                              style={{ background: 'none', border: 'none', padding: 0, color: '#4a6d8c', fontSize: '12px', cursor: 'pointer', fontFamily: 'inherit' }}>
                              {menuOpen ? 'Close' : 'Not for us right now'}
                            </button>
                          )}
                          {menuOpen && (
                            <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                              <button onClick={() => choose(f.name, 'forego')} style={choiceBtn}>Not for this clinic</button>
                              <button onClick={() => choose(f.name, 'dismiss')} style={choiceBtn}>Set aside</button>
                              <button onClick={() => choose(f.name, 'delay', plusDays(7))} style={choiceBtn}>Remind me in a week</button>
                              <button onClick={() => choose(f.name, 'delay', plusDays(30))} style={choiceBtn}>Remind me in a month</button>
                              <button onClick={() => choose(f.name, 'delay', plusDays(90))} style={choiceBtn}>Remind me in 3 months</button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                ) : (
                  <div style={{ background: '#fff', border: `1px solid ${f.border}`, borderRadius: '12px', padding: '20px' }}>
                    <p style={{ fontSize: '13px', fontWeight: '500', color: '#0d2d5e', margin: '0 0 6px' }}>{f.name}</p>
                    <p style={{ fontSize: '12px', color: '#827d76', lineHeight: '1.55', marginBottom: '14px' }}>{f.desc}</p>
                    <span style={{ background: '#f4f7fb', color: '#a8a39c', fontSize: '11px', fontWeight: '500', padding: '3px 10px', borderRadius: '20px', border: '1px solid #e8e6e2' }}>
                      Coming soon
                    </span>
                  </div>
                )}
                {isOpen && desc && (
                  <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 50, marginTop: '4px', background: '#0d2d5e', borderRadius: '10px', padding: '12px 14px', boxShadow: '0 4px 16px rgba(13,45,94,.18)' }}>
                    <p style={{ fontSize: '12px', color: '#e8f3fb', lineHeight: '1.65', margin: 0 }}>{desc}</p>
                  </div>
                )}
              </div>
            )
          })}
        </div>
       </div>
            )
          })}
        </div>
      )}
    </div>
  )
}