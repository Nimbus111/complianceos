import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { US_STATES, stateFromSlug, stateSlug } from '@/lib/us-states'

type Props = { params: Promise<{ state: string }> }

export function generateStaticParams() {
  return US_STATES.map(name => ({ state: stateSlug(name) }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { state } = await params
  const name = stateFromSlug(state)
  if (!name) return { title: { absolute: 'State x-ray compliance requirements' } }
  const title = `${name} X-ray Compliance Requirements`
  const description = `${name} x-ray compliance requirements: the radiation control agency, state forms, and the facility types and modalities on file. The search stays free.`
  return {
    title: { absolute: title },
    description,
    openGraph: { title, description, url: `https://app.theradiologycoach.com/requirements/${state}` },
  }
}

export default async function StateRequirementsPage({ params }: Props) {
  const { state } = await params
  const name = stateFromSlug(state)
  if (!name) notFound()

  const supabase = await createClient()
  const [{ data: contact }, { data: forms }, { data: records }] = await Promise.all([
    supabase.from('states').select('agency_name, agency_director, agency_phone, agency_email, agency_notes').eq('state_name', name).maybeSingle(),
    supabase.from('state_forms').select('form_name, form_description, classification').eq('state_name', name).order('sort_order'),
    supabase.from('regulations').select('facility_type_name, modality_name, plain_language_summary').eq('state_name', name).order('facility_type_name'),
  ])

  return (
    <div style={{ minHeight: '100vh', fontFamily: 'Inter, system-ui, sans-serif', background: '#f0f4f8' }}>
      <nav style={{ background: '#0d2d5e', padding: '0 32px', height: '64px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Link href="/" style={{ color: '#fff', fontSize: '14px', fontWeight: 500, textDecoration: 'none' }}>X-ray Compliance Hub</Link>
        <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
          <Link href="/requirements" style={{ color: '#8bb4d4', fontSize: '13px', textDecoration: 'none' }}>All states</Link>
          <Link href="/pricing" style={{ color: '#8bb4d4', fontSize: '13px', textDecoration: 'none' }}>Pricing</Link>
        </div>
      </nav>
      <div style={{ maxWidth: '860px', margin: '0 auto', padding: '36px 24px 64px' }}>
        <p style={{ fontSize: '12px', color: '#4a6d8c', margin: '0 0 8px' }}>
          <Link href="/requirements" style={{ color: '#1a5fa8', textDecoration: 'none' }}>State requirements</Link>
        </p>
        <h1 style={{ fontSize: '32px', fontWeight: 600, color: '#0d2d5e', lineHeight: 1.2, margin: '0 0 12px' }}>
          {name} x-ray compliance requirements
        </h1>
        <p style={{ fontSize: '15px', color: '#4a6d8c', lineHeight: 1.6, margin: '0 0 20px' }}>
          This page uses the agency, forms, and regulation records on file for {name}. It is not a substitute for the state agency.
        </p>
        <p style={{ margin: '0 0 28px' }}>
          <Link href={`/?state=${encodeURIComponent(name)}`} style={{ color: '#fff', background: '#0d2d5e', fontSize: '14px', fontWeight: 600, textDecoration: 'none', padding: '10px 16px', borderRadius: '8px', display: 'inline-block' }}>
            Search {name} requirements
          </Link>
        </p>

        <section style={{ background: '#fff', border: '1px solid #dce8f5', borderRadius: '12px', padding: '20px 22px', marginBottom: '16px' }}>
          <h2 style={{ fontSize: '16px', fontWeight: 600, color: '#0d2d5e', margin: '0 0 8px' }}>State radiation control agency</h2>
          {contact?.agency_name ? (
            <>
              <p style={{ fontSize: '14px', fontWeight: 500, color: '#0d2d5e', margin: '0 0 4px' }}>{contact.agency_name}</p>
              {contact.agency_director && <p style={{ fontSize: '13px', color: '#4a6d8c', margin: '0 0 8px' }}>{contact.agency_director}</p>}
              <p style={{ fontSize: '13px', color: '#1a5fa8', margin: 0 }}>
                {contact.agency_phone && <span>{contact.agency_phone}</span>}
                {contact.agency_phone && contact.agency_email && <span> · </span>}
                {contact.agency_email && <a href={`mailto:${contact.agency_email}`} style={{ color: '#1a5fa8' }}>{contact.agency_email}</a>}
              </p>
              {contact.agency_notes && <p style={{ fontSize: '13px', color: '#4a6d8c', lineHeight: 1.6, margin: '10px 0 0' }}>{contact.agency_notes}</p>}
            </>
          ) : (
            <p style={{ fontSize: '13px', color: '#4a6d8c', margin: 0 }}>No agency contact is on file for {name} yet.</p>
          )}
        </section>

        <section style={{ background: '#fff', border: '1px solid #dce8f5', borderRadius: '12px', padding: '20px 22px', marginBottom: '16px' }}>
          <h2 style={{ fontSize: '16px', fontWeight: 600, color: '#0d2d5e', margin: '0 0 10px' }}>State forms</h2>
          {forms && forms.length > 0 ? (
            <ul style={{ margin: 0, paddingLeft: '18px' }}>
              {forms.map(form => (
                <li key={form.form_name} style={{ fontSize: '14px', color: '#0d2d5e', lineHeight: 1.5, marginBottom: '8px' }}>
                  <span style={{ fontWeight: 500 }}>{form.form_name}</span>
                  {form.classification ? <span style={{ color: '#4a6d8c' }}> · {form.classification}</span> : null}
                  {form.form_description ? <span style={{ display: 'block', color: '#4a6d8c', fontWeight: 400 }}>{form.form_description}</span> : null}
                </li>
              ))}
            </ul>
          ) : (
            <p style={{ fontSize: '13px', color: '#4a6d8c', margin: 0 }}>No state forms are on file for {name} yet.</p>
          )}
        </section>

        <section style={{ background: '#fff', border: '1px solid #dce8f5', borderRadius: '12px', padding: '20px 22px' }}>
          <h2 style={{ fontSize: '16px', fontWeight: 600, color: '#0d2d5e', margin: '0 0 10px' }}>Records on file</h2>
          {records && records.length > 0 ? (
            records.map((row, i) => (
              <article key={`${row.facility_type_name}-${row.modality_name}-${i}`} style={{ borderTop: i === 0 ? 'none' : '1px solid #eef3fb', padding: '12px 0' }}>
                <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#0d2d5e', margin: '0 0 6px' }}>
                  {[row.facility_type_name, row.modality_name].filter(Boolean).join(' · ') || name}
                </h3>
                <p style={{ fontSize: '14px', color: '#1e1c1a', lineHeight: 1.65, margin: 0 }}>
                  {row.plain_language_summary || 'A compliance summary is not on file for this facility type and modality yet.'}
                </p>
              </article>
            ))
          ) : (
            <p style={{ fontSize: '13px', color: '#4a6d8c', margin: 0 }}>Regulation records for {name} are still being added.</p>
          )}
        </section>
      </div>
    </div>
  )
}
