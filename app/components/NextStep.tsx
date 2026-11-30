import type { NextStepModel } from '@/lib/guide'

const tones: Record<NextStepModel['tone'], { bg: string; border: string; label: string; button: string }> = {
  required: { bg: '#fff', border: '#0d2d5e', label: '#0d2d5e', button: '#0d2d5e' },
  record: { bg: '#fff', border: '#1a5fa8', label: '#1a5fa8', button: '#1a5fa8' },
  worth: { bg: '#f8fffe', border: '#2d6a4f', label: '#2d6a4f', button: '#2d6a4f' },
  review: { bg: '#fff', border: '#6b46c1', label: '#6b46c1', button: '#6b46c1' },
  clear: { bg: '#edfaf3', border: '#b8e8cc', label: '#2d6a4f', button: '#2d6a4f' },
}

export default function NextStep({ step }: { step: NextStepModel }) {
  const tone = tones[step.tone]
  return (
    <div style={{ background: tone.bg, border: `1px solid ${tone.border}`, borderRadius: '12px', padding: '18px 20px', marginBottom: '20px', fontFamily: 'Inter, system-ui, sans-serif' }}>
      <p style={{ fontSize: '11px', fontWeight: '600', color: tone.label, textTransform: 'uppercase', letterSpacing: '.08em', margin: '0 0 6px' }}>{step.eyebrow}</p>
      <p style={{ fontSize: '18px', fontWeight: '500', color: '#0d2d5e', margin: '0 0 8px' }}>{step.title}</p>
      <p style={{ fontSize: '13px', color: '#4a6d8c', lineHeight: 1.6, margin: '0 0 14px' }}>{step.detail}</p>
      <a href={step.href} style={{ display: 'inline-block', background: tone.button, color: '#fff', fontSize: '13px', fontWeight: '500', padding: '8px 16px', borderRadius: '8px', textDecoration: 'none' }}>
        {step.action}
      </a>
    </div>
  )
}
