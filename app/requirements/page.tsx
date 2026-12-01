import type { Metadata } from 'next'
import Link from 'next/link'
import { US_STATES, stateSlug } from '@/lib/us-states'

export const metadata: Metadata = {
  title: { absolute: 'State X-Ray Compliance Requirements by State' },
  description: 'Open the x-ray compliance requirements page for a state. Each page lists the radiation control agency, state forms, and the facility types and modalities on file. The search stays free.',
  openGraph: {
    title: 'State X-Ray Compliance Requirements by State',
    description: 'Open the x-ray compliance requirements page for a state. The search stays free.',
    url: 'https://app.theradiologycoach.com/requirements',
  },
}

export default function RequirementsIndexPage() {
  return (
    <div style={{ minHeight: '100vh', fontFamily: 'Inter, system-ui, sans-serif', background: '#f0f4f8' }}>
      <nav style={{ background: '#0d2d5e', padding: '0 32px', height: '64px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Link href="/" style={{ color: '#fff', fontSize: '14px', fontWeight: 500, textDecoration: 'none' }}>X-ray Compliance Hub</Link>
        <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
          <Link href="/" style={{ color: '#8bb4d4', fontSize: '13px', textDecoration: 'none' }}>Search</Link>
          <Link href="/pricing" style={{ color: '#8bb4d4', fontSize: '13px', textDecoration: 'none' }}>Pricing</Link>
          <Link href="/about" style={{ color: '#8bb4d4', fontSize: '13px', textDecoration: 'none' }}>About</Link>
        </div>
      </nav>
      <div style={{ maxWidth: '860px', margin: '0 auto', padding: '40px 24px 64px' }}>
        <h1 style={{ fontSize: '32px', fontWeight: 600, color: '#0d2d5e', margin: '0 0 10px' }}>
          State x-ray compliance requirements
        </h1>
        <p style={{ fontSize: '15px', color: '#4a6d8c', lineHeight: 1.6, margin: '0 0 24px' }}>
          Pick a state to see the radiation control agency, the forms on file, and the facility types and modalities in the record. The free search is on the homepage.
        </p>
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '8px 16px' }}>
          {US_STATES.map(name => (
            <li key={name}>
              <Link href={`/requirements/${stateSlug(name)}`} style={{ color: '#1a5fa8', fontSize: '14px', textDecoration: 'none' }}>
                {name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
