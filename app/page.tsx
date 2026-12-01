'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { US_STATES } from '@/lib/us-states'

const MODALITY_SEARCH_TERMS: Record<string, string[]> = {
  'General Radiography':     ['General Radiograph', 'GenRad'],
  'C-arm Fluoroscopy':       ['C-arm'],
  'Mobile X-ray':            ['Mobile'],
  'Portable/Handheld X-ray': ['Portable', 'Handheld'],
  'CT':                      ['Tomography'],
  'CBCT':                    ['Cone Beam', 'CBCT'],
  'Fluoroscopy':             ['Fluoroscopy'],
}

const FACILITY_SEARCH: Record<string, string> = {
  'Physician Office': 'Medical Clinic',
}

const FACILITY_TYPE_OPTIONS = [
  'Dental', 'Podiatry', 'Chiropractic', 'Imaging Center', 'Physician Office',
  'Urgent Care', 'Veterinary', 'Hospital', 'Other',
]

function StateFromQuery({ onState }: { onState: (state: string) => void }) {
  const params = useSearchParams()
  useEffect(() => {
    const named = params.get('state')
    if (named && US_STATES.includes(named)) onState(named)
  }, [params, onState])
  return null
}

export default function HomePage() {
  const [state, setState] = useState('')
  const [modality, setModality] = useState('')
  const [facilityType, setFacilityType] = useState('')
  const [modalities, setModalities] = useState(Object.keys(MODALITY_SEARCH_TERMS).map(name => ({ id: name, modality_name: name })))
  const [facilityTypes, setFacilityTypes] = useState(FACILITY_TYPE_OPTIONS.map(name => ({ id: name, facility_type_name: name })))
  const [results, setResults] = useState<any[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [stateContact, setStateContact] = useState<any>(null)
  const [stateForms, setStateForms] = useState<any[]>([])

  useEffect(() => {
    const supabase = createClient()
    supabase.from('modalities').select('*').order('sort_order')
      .then(({ data }) => { if (data?.length) setModalities(data) })
    supabase.from('facility_types').select('*').order('sort_order')
      .then(({ data }) => { if (data?.length) setFacilityTypes(data) })
  }, [])

  const handleSearch = async () => {
    if (!state && !modality && !facilityType) return
    setLoading(true)
    setSearched(true)
    const supabase = createClient()
    let query = supabase.from('regulations').select('*')

    if (state) query = query.eq('state_name', state)

    if (modality && MODALITY_SEARCH_TERMS[modality]) {
      const terms = MODALITY_SEARCH_TERMS[modality]
      if (terms.length === 1) {
        query = query.ilike('modality_name', `%${terms[0]}%`)
      } else {
        query = query.or(
          terms.map(t => `modality_name.ilike.%${t}%`).join(',')
        )
      }
    }

    if (facilityType) {
      const term = FACILITY_SEARCH[facilityType] || facilityType
      query = query.ilike('facility_type_name', `%${term}%`)
    }

    const { data } = await query.limit(1)
    setResults(data || [])

    if (state) {
      const { data: contact } = await supabase
        .from('states')
        .select('agency_name, agency_director, agency_phone, agency_email, agency_notes')
        .eq('state_name', state)
        .single()
      setStateContact(contact || null)
    } else {
      setStateContact(null)
    }
    if (state) {
  const { data: forms } = await supabase
    .from('state_forms')
    .select('form_name, form_description, classification, for_service_providers')
    .eq('state_name', state)
    .order('sort_order')
    .limit(6)
  setStateForms(forms || [])
} else {
  setStateForms([])
}
    setLoading(false)
  }

  const canSearch = state || modality || facilityType

  const lbl: React.CSSProperties = {
    fontSize: '10px', fontWeight: '500', color: '#1a5fa8',
    textTransform: 'uppercase', letterSpacing: '0.09em',
    marginBottom: '4px', display: 'block',
  }
  const val: React.CSSProperties = {
    fontSize: '13px', color: '#1e1c1a', lineHeight: '1.65', margin: 0,
  }
  const valReq: React.CSSProperties = {
    ...val, fontWeight: '500', color: '#0d2d5e',
  }

  function Item({ label, value, required }: { label: string; value: any; required?: boolean }) {
    if (value === null || value === undefined || value === false || value === '' || value === 'n/a') return null
    const display = value === true ? 'Required' : String(value)
    return (
      <div style={{ marginBottom: '14px' }}>
        <span style={lbl}>{label}</span>
        <p style={required || value === true ? valReq : val}>{display}</p>
      </div>
    )
  }

  function Panel({ title, icon, children }: { title: string; icon: string; children: React.ReactNode }) {
    return (
      <div style={{ background: '#fff', border: '1px solid #dce8f5', borderRadius: '10px', padding: '18px 20px', flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', paddingBottom: '10px', borderBottom: '1px solid #eef3fb' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '14px', color: '#1a5fa8' }}>◈</span>
            <span style={{ fontSize: '14px', fontWeight: '500', color: '#0d2d5e' }}>{title}</span>
          </div>
          <span style={{ fontSize: '11px', color: '#a8a39c' }}>Regulations table</span>
        </div>
        {children}
      </div>
    )
  }

  function Section({ title, children }: { title: string; children: React.ReactNode }) {
    return (
      <div style={{ marginBottom: '28px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
          <span style={{ fontSize: '11px', fontWeight: '500', color: '#0d2d5e', letterSpacing: '0.1em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{title}</span>
          <div style={{ flex: 1, height: '1px', background: '#c2ddf0' }} />
        </div>
        <div style={{ display: 'flex', gap: '14px' }}>{children}</div>
      </div>
    )
  }

  function RegulationResult({ reg }: { reg: any }) {
    const hasLeftReg = reg.facility_registration_req || reg.registration_notes || reg.annual_renewal || reg.state_own_reg_form || reg.form_2579_rules || reg.renewal_timeline
    const hasRightReg = reg.shielding_plan_req || reg.shielding_approval_req || reg.shielding_party || reg.post_install_inspection || reg.shielding_expectations || reg.con_required
    const hasLeftEq = reg.post_install_requirements || reg.qa_testing || reg.service_notes || reg.retain_service_docs || reg.equipment_training_records
    const hasRightEq = reg.operator_credentials || reg.dosimetry_monitoring || reg.dosimetry_notes || reg.lead_aprons_req || reg.lead_apron_inspection || reg.lead_apron_notes
    const hasLeftSafety = reg.keep_exposure_records || reg.pregnancy_protocols || reg.service_provider_docs
    const hasRightSafety = reg.notify_state_timeframe || reg.notify_remove_unit || reg.termination_notes

    return (
      <div style={{ marginBottom: '32px' }}>
        <div style={{ background: '#fff', border: '1px solid #dce8f5', borderRadius: '10px', padding: '18px 20px', marginBottom: '14px' }}>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: '500', color: '#1a5fa8', background: '#e8f3fb', border: '1px solid #c2ddf0', borderRadius: '20px', padding: '2px 10px' }}>
              Plain language summary
            </span>
          </div>
          <p style={{ fontSize: '11px', color: '#a8a39c', marginBottom: '4px' }}>
            {[reg.state_name, reg.facility_type_name, reg.modality_name].filter(Boolean).join(' · ')}
          </p>
          {reg.equipment_performance_eval && (
              <div style={{ background: '#fefafb', border: '2px solid #931621', borderRadius: '8px', padding: '12px 16px', marginBottom: '10px', display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                <span style={{ fontSize: '16px', flexShrink: 0 }}>⚠️</span>
                <div>
                  <p style={{ fontSize: '12px', fontWeight: '600', color: '#931621', marginBottom: '3px' }}>Equipment Performance Evaluation Required</p>
                  <p style={{ fontSize: '12px', color: '#1e1c1a', lineHeight: '1.6', margin: 0 }}>
                    {reg.state_name} requires an EPE by a qualified physicist upon installation, after major repairs, and annually. Full details in the State Compliance Guide.
                  </p>
                </div>
              </div>
            )}
            {reg.post_install_requirements && (
            <p style={{ fontSize: '11px', color: '#2d6a4f', background: '#edfaf3', border: '1px solid #b8e8cc', borderRadius: '20px', display: 'inline-block', padding: '2px 10px', marginBottom: '10px' }}>
              Applies to: {reg.post_install_requirements}
            </p>
          )}
          {reg.plain_language_summary ? (
            <p style={{ fontSize: '14px', color: '#1e1c1a', lineHeight: '1.75', margin: 0 }}>{reg.plain_language_summary}</p>
          ) : (
            <p style={{ fontSize: '13px', color: '#827d76', lineHeight: '1.65', margin: 0, fontStyle: 'italic' }}>
              Compliance summary available once AI field is populated in Airtable for this state and modality.
            </p>
          )}
        </div>

        {(hasLeftReg || hasRightReg) && (
          <Section title="Registration &amp; licensing">
            {hasLeftReg && (
              <Panel title="Machine registration" icon="certificate">
                <Item label="Facility registration" value={reg.facility_registration_req} required />
                <Item label="Registration notes" value={reg.registration_notes} />
                <Item label="Annual renewal" value={reg.annual_renewal} required />
                <Item label="Renewal timeline" value={reg.renewal_timeline} />
                <Item label="State registration form" value={reg.state_own_reg_form ? 'State provides its own registration form' : null} />
                <Item label="Form 2579 rules" value={reg.form_2579_rules} />
              </Panel>
            )}
            {hasRightReg && (
              <Panel title="Shielding &amp; installation" icon="shield">
                <Item label="Shielding plan required" value={reg.shielding_plan_req} required />
                <Item label="State approval required" value={reg.shielding_approval_req} required />
                <Item label="Shielding party" value={reg.shielding_party} />
                <Item label="Post-installation inspection" value={reg.post_install_inspection} required />
                <Item label="Shielding requirements" value={reg.shielding_expectations} />
                <Item label="Certificate of need" value={reg.con_required} />
              </Panel>
            )}
          </Section>
        )}

        {(hasLeftEq || hasRightEq) && (
          <Section title="Equipment &amp; operations">
            {hasLeftEq && (
              <Panel title="X-ray machine care" icon="tool">
                <Item label="Quality assurance testing" value={reg.qa_testing} required />
                <Item label="Service notes" value={reg.service_notes} />
                <Item label="Retain service documents" value={reg.retain_service_docs ? 'Yes — all maintenance records, repair invoices, and service reports retained on-site.' : null} required />
                <Item label="Equipment training records" value={reg.equipment_training_records} required />
              </Panel>
            )}
            {hasRightEq && (
              <Panel title="X-ray operator protocols" icon="user">
                <Item label="Operator credentials" value={reg.operator_credentials} />
                <Item label="Dosimetry monitoring" value={reg.dosimetry_monitoring} required />
                <Item label="Dosimetry notes" value={reg.dosimetry_notes} />
                <Item label="Lead aprons required" value={reg.lead_aprons_req && reg.lead_aprons_req !== 'n/a' ? reg.lead_aprons_req : null} required />
                <Item label="Lead apron inspection" value={reg.lead_apron_inspection} />
                <Item label="Lead apron notes" value={reg.lead_apron_notes} />
              </Panel>
            )}
          </Section>
        )}

        {(hasLeftSafety || hasRightSafety) && (
          <Section title="Safety &amp; compliance documentation">
            {hasLeftSafety && (
              <Panel title="Personnel &amp; safety" icon="shield-lock">
                <Item label="Keep exposure records" value={reg.keep_exposure_records} required />
                <Item label="Pregnancy protocols" value={reg.pregnancy_protocols} />
                <Item label="Service provider documentation" value={reg.service_provider_docs} required />
              </Panel>
            )}
            {hasRightSafety && (
              <Panel title="Notifications &amp; reporting" icon="bell">
                <Item label="Timeframe to notify state" value={reg.notify_state_timeframe} />
                <Item label="Procedure for removing x-ray unit" value={reg.notify_remove_unit} />
                <Item label="Theft/vandalism reporting" value={reg.termination_notes} />
              </Panel>
            )}
          </Section>
        )}
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', fontFamily: 'Inter, system-ui, sans-serif', background: '#f0f4f8' }}>
      <Suspense fallback={null}>
        <StateFromQuery onState={setState} />
      </Suspense>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify({
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Organization',
              name: 'The Radiology Coach',
              url: 'https://app.theradiologycoach.com',
              founder: { '@type': 'Person', name: 'Gregory Turner' },
              sameAs: [
                'https://www.theradiologycoach.com',
                'https://www.youtube.com/c/TheRadiologyCoach',
                'https://www.linkedin.com/in/greg-turner-1396868/',
                'https://www.instagram.com/theradiologycoach',
                'https://www.facebook.com/gturnerconsultants',
              ],
            },
            {
              '@type': 'Product',
              name: 'X-ray Compliance Hub',
              category: 'X-ray compliance software',
              brand: { '@type': 'Brand', name: 'The Radiology Coach' },
              description: 'State-specific x-ray compliance requirements for medical facilities.',
              offers: [
                { '@type': 'Offer', name: 'Professional', price: '49', priceCurrency: 'USD', description: 'Medical facility, per month' },
                { '@type': 'Offer', name: 'Dealer / Service Provider', price: '149', priceCurrency: 'USD', description: 'Per month' },
              ],
            },
          ],
        }) }}
      />

      <nav className="hub-nav" style={{ background: '#0d2d5e', padding: '0 32px', height: '64px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: 'rgba(255,255,255,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ fontSize: '18px', color: '#8bb4d4' }}>◈</span>
            </div>
            <div>
              <p style={{ color: '#fff', fontSize: '14px', fontWeight: '500', margin: 0 }}>X-ray Compliance Hub</p>
              <p style={{ color: '#8bb4d4', fontSize: '11px', margin: 0 }}>Powered by The Radiology Coach</p>
            </div>
          </div>
        </div>
        <div className="hub-nav-links" style={{ display: 'flex', gap: '24px', alignItems: 'center' }}>
          <a href="/about" style={{ color: '#8bb4d4', fontSize: '13px', textDecoration: 'none' }}>About</a>
          <a href="/pricing" style={{ color: '#8bb4d4', fontSize: '13px', textDecoration: 'none' }}>Pricing</a>
          <a href="/login" style={{ color: '#fff', fontSize: '13px', textDecoration: 'none', border: '1px solid rgba(255,255,255,0.25)', padding: '6px 16px', borderRadius: '8px' }}>Sign in</a>
          <a href="/get-started" style={{ background: '#1a72e8', color: '#fff', fontSize: '13px', fontWeight: '500', padding: '7px 18px', borderRadius: '8px', textDecoration: 'none' }}>Get started</a>
        </div>
      </nav>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Dancing+Script:wght@600&display=swap');
        .hub-search { display: flex; gap: 12px; align-items: flex-end; flex-wrap: wrap; }
        .hub-paths { display: grid; grid-template-columns: 1fr 1.15fr; gap: 14px; }
        .hub-pain { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
        .hub-quotes { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 20px; }
        .hub-toolkit { list-style: none; margin: 0; padding: 18px 22px; display: grid; grid-template-columns: 1fr 1fr; gap: 10px 32px; background: #fff; border: 1px solid #dce8f5; border-radius: 12px; }
        .hub-toolkit li { position: relative; padding-left: 16px; font-size: 14px; line-height: 1.4; color: #0d2d5e; font-weight: 500; }
        .hub-toolkit li::before { content: ""; position: absolute; left: 0; top: 7px; width: 6px; height: 6px; border-radius: 50%; background: #1a5fa8; }
        .hub-toolkit li.hub-more { color: #4a6d8c; font-weight: 500; font-style: italic; }
        .hub-toolkit li.hub-more::before { background: #c2ddf0; }
        .hub-hero { display: grid; grid-template-columns: 1fr 232px; column-gap: 28px; row-gap: 14px; align-items: start; }
        .hub-intro { display: contents; }
        .hub-intro-copy { grid-column: 1; grid-row: 1; }
        .hub-example { position: relative; margin: 0 0 20px; }
        .hub-example img { width: 100%; height: auto; display: block; border: 1px solid #dce8f5; border-radius: 10px; box-shadow: 0 10px 24px rgba(13, 45, 94, 0.12); background: #fff; }
        .hub-example-note {
          position: absolute; top: 11%; right: 2.5%; margin: 0; max-width: 230px;
          font-family: "Dancing Script", "Segoe Script", cursive;
          font-size: 30px; font-weight: 600; line-height: 1.05; color: #0d2d5e;
          text-align: right; transform: rotate(-8deg); transform-origin: 100% 0;
          pointer-events: none;
          text-shadow: 0 0 2px #fff, 1px 1px 0 #fff, -1px 1px 0 #fff, 1px -1px 0 #fff, -1px -1px 0 #fff;
        }
        .hub-example figcaption { margin: 8px 0 0; font-size: 12px; line-height: 1.4; color: #4a6d8c; }
        .hub-doc-wrap { grid-column: 2; grid-row: 1 / span 2; position: relative; width: 232px; flex-shrink: 0; filter: drop-shadow(0 14px 28px rgba(13, 45, 94, 0.16)); }
        .hub-search-card { grid-column: 1; grid-row: 2; }
        .hub-doc { width: 100%; display: block; }
        .hub-stamp { position: absolute; width: 52%; left: 24%; bottom: 5%; mix-blend-mode: multiply; transform: rotate(-8deg); pointer-events: none; }
        .hub-amount {
          white-space: normal;
          font-size: 42px !important;
          font-weight: 800 !important;
          line-height: 1.08 !important;
          letter-spacing: -0.02em;
          margin: 0 0 6px;
          color: #0d2d5e;
          text-shadow:
            1px 1px 0 #d5e4f2,
            2px 2px 0 #8bb4d4,
            3px 3px 0 #1a5fa8,
            4px 5px 8px rgba(13, 45, 94, 0.28);
        }
        @media (max-width: 1100px) {
          .hub-amount { font-size: 36px !important; }
        }
        @media (max-width: 720px) {
          .hub-paths, .hub-pain, .hub-quotes, .hub-toolkit { grid-template-columns: 1fr; }
          .hub-amount { white-space: normal; font-size: 34px !important; }
          .hub-intro { flex-direction: column; align-items: flex-start; gap: 18px; }
          .hub-doc-wrap { width: 180px; }
          .hub-nav { height: auto !important; padding: 12px 16px !important; flex-wrap: wrap; gap: 10px; }
          .hub-nav-links { flex-wrap: wrap; gap: 8px !important; }
          .hub-nav-links a { min-height: 44px; display: inline-flex; align-items: center; }
          .hub-hero { display: flex; flex-direction: column; }
          .hub-intro { display: contents; }
          .hub-intro-copy { order: 1; }
          .hub-search-card { order: 2; }
          .hub-doc-wrap { order: 3; width: 160px; margin-top: 16px; }
          .hub-example-note { font-size: 22px; max-width: 160px; top: 12%; }
          .hub-search { flex-direction: column; align-items: stretch; }
          .hub-search button { width: 100%; }
        }
      `}</style>

      <div style={{ background: '#0d2d5e', padding: '18px 24px' }}>
        <div style={{ maxWidth: '1040px', margin: '0 auto' }}>
          <p style={{ margin: 0, fontSize: '22px', fontWeight: '600', color: '#fff', lineHeight: 1.3 }}>
            Is your clinic <span style={{ letterSpacing: '0.04em' }}>EXPOSED?</span>
          </p>
        </div>
      </div>

      <div style={{ background: '#f0f4f8', padding: '16px 24px 28px' }}>
        <div className="hub-hero" style={{ maxWidth: '1040px', margin: '0 auto' }}>
          <div className="hub-intro">
            <div className="hub-intro-copy">
              <h1 className="hub-amount">
                Get Your X-ray Machines Compliant TODAY!!
              </h1>
              <p style={{ fontSize: '15px', color: '#4a6d8c', lineHeight: '1.4', margin: '0 0 6px' }}>
                Built for practice managers at clinics, chiropractic, podiatry, dental, and veterinary offices.
              </p>
              <p style={{ fontSize: '18px', color: '#0d2d5e', lineHeight: '1.4', margin: 0, fontWeight: '500' }}>
                <span style={{ textDecoration: 'underline', textUnderlineOffset: '3px' }}>Avoid state fines</span> up to <span style={{ fontWeight: '700' }}>$50K</span> per violation!!
              </p>
            </div>
            <div className="hub-doc-wrap">
              <img className="hub-doc" src="/violation-notice.svg?v=5" alt="Notice of violation from a state radiation control program" />
              <img className="hub-stamp" src="/stamp-x.jpg" alt="Red rubber stamp with an X" />
            </div>
          </div>

          <div className="hub-search-card" style={{ background: '#fff', border: '1px solid #dce8f5', borderRadius: '12px', padding: '18px 18px 16px', boxShadow: '0 8px 24px rgba(13, 45, 94, 0.06)' }}>
            <p style={{ fontSize: '15px', fontWeight: '600', color: '#0d2d5e', margin: '0 0 6px' }}>See the requirements for your clinic.</p>
            <p style={{ fontSize: '12px', color: '#4a6d8c', lineHeight: '1.55', margin: '0 0 14px' }}>
              The search uses the state, facility type, and modalities you choose. An account stores the facility name, equipment, and documents you add.
            </p>
            <div className="hub-search">
              <div style={{ flex: 1, minWidth: '160px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#0d2d5e', marginBottom: '6px', letterSpacing: '0.04em', textTransform: 'uppercase' }}>State</label>
                <select value={state} onChange={e => setState(e.target.value)}
                  style={{ width: '100%', height: '48px', border: '1.5px solid #1a5fa8', borderRadius: '8px', padding: '0 12px', fontSize: '14px', color: '#0d2d5e', background: '#fff', cursor: 'pointer', outline: 'none' }}>
                  <option value="">Select state...</option>
                  {US_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div style={{ flex: 1, minWidth: '160px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#0d2d5e', marginBottom: '6px', letterSpacing: '0.04em', textTransform: 'uppercase' }}>Facility type</label>
                <select value={facilityType} onChange={e => setFacilityType(e.target.value)}
                  style={{ width: '100%', height: '48px', border: '1.5px solid #1a5fa8', borderRadius: '8px', padding: '0 12px', fontSize: '14px', color: '#0d2d5e', background: '#fff', cursor: 'pointer', outline: 'none' }}>
                  <option value="">All facility types</option>
                  {facilityTypes.map(f => <option key={f.id} value={f.facility_type_name}>{f.facility_type_name}</option>)}
                </select>
              </div>
              <div style={{ flex: 1, minWidth: '160px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#0d2d5e', marginBottom: '6px', letterSpacing: '0.04em', textTransform: 'uppercase' }}>Modality</label>
                <select value={modality} onChange={e => setModality(e.target.value)}
                  style={{ width: '100%', height: '48px', border: '1.5px solid #1a5fa8', borderRadius: '8px', padding: '0 12px', fontSize: '14px', color: '#0d2d5e', background: '#fff', cursor: 'pointer', outline: 'none' }}>
                  <option value="">All modalities</option>
                  {modalities.map(m => <option key={m.id} value={m.modality_name}>{m.modality_name}</option>)}
                </select>
              </div>
              <button onClick={handleSearch} disabled={!canSearch || loading}
                style={{ height: '48px', padding: '0 28px', background: canSearch ? '#0d2d5e' : '#c2ddf0', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '15px', fontWeight: '600', cursor: canSearch ? 'pointer' : 'default', whiteSpace: 'nowrap' }}>
                {loading ? 'Searching...' : 'Search'}
              </button>
            </div>
            <p style={{ fontSize: '13px', margin: '12px 0 0' }}>
              <a href="/requirements" style={{ color: '#1a5fa8', textDecoration: 'none' }}>Open a state&apos;s requirements page</a>
            </p>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: '860px', margin: '0 auto', padding: '16px 24px 60px' }}>

        {searched && !loading && results && results.length === 0 && (
          <div style={{ background: '#fff', border: '1px solid #dce8f5', borderRadius: '10px', padding: '48px 24px', textAlign: 'center', marginBottom: '32px' }}>
            <p style={{ color: '#0d2d5e', fontWeight: '500', marginBottom: '8px', fontSize: '15px' }}>No results found</p>
            <p style={{ color: '#827d76', fontSize: '13px', lineHeight: '1.6', maxWidth: '360px', margin: '0 auto' }}>
              Try adjusting your filters or searching by state only. Regulation data is being added state by state.
            </p>
          </div>
        )}

        {results && results.length > 0 && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <p style={{ fontSize: '12px', color: '#4a6d8c', fontWeight: '500' }}>
                {results.length} compliance record{results.length !== 1 ? 's' : ''} found
              </p>
            </div>

            {results.map(reg => <RegulationResult key={reg.id} reg={reg} />)}

            {stateContact && (stateContact.agency_name || stateContact.agency_phone) && (
              <div style={{ background: '#fff', border: '1px solid #dce8f5', borderRadius: '10px', padding: '20px 24px', marginBottom: '28px' }}>
                <p style={{ fontSize: '10px', fontWeight: '500', color: '#4a6d8c', textTransform: 'uppercase', letterSpacing: '0.09em', marginBottom: '10px' }}>
                  State radiation control agency
                </p>
                {stateContact.agency_name && (
                  <p style={{ fontSize: '14px', fontWeight: '500', color: '#0d2d5e', marginBottom: '3px' }}>{stateContact.agency_name}</p>
                )}
                {stateContact.agency_director && (
                  <p style={{ fontSize: '12px', color: '#827d76', marginBottom: '10px' }}>{stateContact.agency_director}</p>
                )}
                <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
                  {stateContact.agency_phone && (
                    <a href={`tel:${stateContact.agency_phone}`} style={{ fontSize: '13px', color: '#1a5fa8', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '5px' }}>
                      ☎ {stateContact.agency_phone}
                    </a>
                  )}
                  {stateContact.agency_email && (
                    <a href={`mailto:${stateContact.agency_email}`} style={{ fontSize: '13px', color: '#1a5fa8', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '5px' }}>
                      ✉ {stateContact.agency_email}
                    </a>
                  )}
                </div>
                {stateContact.agency_notes && (
                  <p style={{ fontSize: '12px', color: '#827d76', marginTop: '10px', lineHeight: '1.55', paddingTop: '10px', borderTop: '1px solid #eef3fb' }}>{stateContact.agency_notes}</p>
                )}
              </div>
            )}

            <div style={{ marginBottom: '28px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                <span style={{ fontSize: '11px', fontWeight: '600', color: '#0d2d5e', letterSpacing: '0.1em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>What you do with this result</span>
                <div style={{ flex: 1, height: '1px', background: '#c2ddf0' }} />
              </div>
              <div className="hub-paths">
                <div style={{ background: '#fff', border: '1px solid #dce8f5', borderRadius: '12px', padding: '22px 20px' }}>
                  <p style={{ fontSize: '11px', fontWeight: '600', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#827d76', margin: '0 0 8px' }}>Do it yourself</p>
                  <p style={{ fontSize: '18px', fontWeight: '600', color: '#0d2d5e', margin: '0 0 8px', lineHeight: '1.3' }}>Read the state site on your own</p>
                  <p style={{ fontSize: '14px', color: '#4a6d8c', lineHeight: '1.6', margin: 0 }}>
                    Go to the state website, open the PDFs, and work out which rules apply to this facility and this equipment.
                  </p>
                </div>
                <div style={{ background: '#0d2d5e', borderRadius: '12px', padding: '22px 20px' }}>
                  <p style={{ fontSize: '11px', fontWeight: '600', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#8bb4d4', margin: '0 0 8px' }}>Subscribe</p>
                  <p style={{ fontSize: '18px', fontWeight: '600', color: '#fff', margin: '0 0 8px', lineHeight: '1.3' }}>Keep this clinic ready for good</p>
                  <p style={{ fontSize: '14px', color: '#c5d8ea', lineHeight: '1.6', margin: '0 0 16px' }}>
                    The trial walks you through the requirements. Membership keeps the permanent record: documents in one place, reminders before deadlines, official state forms, coaching for a newer manager, and a history of renewals and certifications.
                  </p>
                  <a href="/get-started" style={{ display: 'inline-block', background: '#fff', color: '#0d2d5e', fontSize: '14px', fontWeight: '600', padding: '11px 18px', borderRadius: '8px', textDecoration: 'none' }}>
                    Start the 14-day trial
                  </a>
                  <p style={{ fontSize: '12px', color: '#8bb4d4', margin: '10px 0 0' }}>Professional membership is $49 a month. A card is required. You are not billed until the trial ends. Cancel anytime.</p>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', marginBottom: '16px', padding: '12px 16px', background: '#f4f7fb', borderRadius: '8px', border: '1px solid #dce8f5' }}>
              <p style={{ fontSize: '12px', color: '#4a6d8c', lineHeight: '1.6', margin: 0 }}>
                Results sourced from official state radiation control regulations. Verify current requirements with your state agency before acting on compliance decisions. Data current as of {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}.
              </p>
            </div>
          </>
        )}

        {!searched && (
  <div>

    <div className="hub-pain" style={{ marginBottom: '20px' }}>
      {[
        { title: 'The unannounced inspection', body: 'State inspectors do not schedule visits. Documentation has to be ready every day.' },
        { title: 'Staff turnover takes compliance with it', body: 'When the person who managed compliance leaves, the record of what was done leaves with them.' },
        { title: 'A citation can stop the room', body: 'A violation can seal equipment. Cancelled appointments are lost revenue.' },
        { title: 'The renewal nobody is watching', body: 'Registration renewal deadlines do not announce themselves. A lapsed registration is a problem on inspection day.' },
      ].map(card => (
        <div key={card.title} style={{ background: '#fff', border: '1px solid #dce8f5', borderRadius: '10px', padding: '16px 18px' }}>
          <p style={{ fontSize: '13px', fontWeight: '600', color: '#0d2d5e', margin: '0 0 6px', lineHeight: '1.4' }}>{card.title}</p>
          <p style={{ fontSize: '13px', color: '#4a6d8c', margin: 0, lineHeight: '1.6' }}>{card.body}</p>
        </div>
      ))}
    </div>

    <figure className="hub-example">
      <img src="/florida-clinic-example.png" alt="Required Actions for a Florida clinic, 3 of 14 complete" />
      <p className="hub-example-note">Comprehensive checklist and organizer!</p>
      <figcaption>Florida Clinic Example</figcaption>
    </figure>

    {/* Authority section */}
    <div style={{ background: '#fff', border: '1px solid #dce8f5', borderRadius: '12px', padding: '28px 32px', marginBottom: '20px', display: 'flex', gap: '28px', alignItems: 'center' }}>
      {process.env.NEXT_PUBLIC_INSTRUCTOR_PHOTO && (
        <img
          src={process.env.NEXT_PUBLIC_INSTRUCTOR_PHOTO}
          alt="Gregory Turner"
          style={{ width: '80px', height: '80px', borderRadius: '50%', objectFit: 'cover', objectPosition: 'center top', border: '3px solid #c2ddf0', flexShrink: 0 }}
        />
      )}
      <div>
        <p style={{ fontSize: '15px', fontWeight: '500', color: '#0d2d5e', marginBottom: '6px', lineHeight: '1.5' }}>
          "I've watched facilities fail inspections not because they were unsafe — but because their documentation wasn't organized. I built ComplianceOS to solve that. It's the system that keeps every requirement, credential, and deadline in one place so that when an inspector walks in, your team is ready in seconds."
        </p>
        <p style={{ fontSize: '12px', color: '#4a6d8c', fontWeight: '500' }}>Gregory Turner · The Radiology Coach · X-ray Compliance Specialist</p>
      </div>
    </div>

    <div className="hub-quotes">
      {[
        { quote: 'I very much appreciate all Greg has done for me, and I enjoyed working with him.', by: 'Andy G. · CEO · Medical Clinic' },
        { quote: 'Greg Turner provides valuable support with X-ray Safety and Positioning courses, as well as software troubleshooting. He is always quick to respond to questions, offers helpful suggestions and solutions, and goes above and beyond to ensure our clinics and teams have the support they need.', by: 'Kirstin F. · Radiology Services Manager' },
      ].map(item => (
        <div key={item.by} style={{ background: '#fff', border: '1px solid #dce8f5', borderRadius: '12px', padding: '18px 22px' }}>
          <p style={{ fontSize: '15px', fontWeight: '500', color: '#0d2d5e', margin: '0 0 8px', lineHeight: '1.5' }}>&ldquo;{item.quote}&rdquo;</p>
          <p style={{ fontSize: '12px', color: '#4a6d8c', fontWeight: '500', margin: 0 }}>{item.by}</p>
        </div>
      ))}
    </div>

    <div style={{ marginBottom: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
        <span style={{ fontSize: '11px', fontWeight: '600', color: '#0d2d5e', letterSpacing: '0.1em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>An X-ray Manager's Toolkit</span>
        <div style={{ flex: 1, height: '1px', background: '#c2ddf0' }} />
      </div>
      <ul className="hub-toolkit">
        {[
          'State Rules Checklist',
          'Inventory Tracker for all x-ray machines and accessories',
          'X-ray Department Calendar and Reminders',
          'X-ray Machine Quality Control Program',
          'Important Document Organizer and Repository',
          'Dosimetry Tracking',
          'State Documents and Forms Library',
          'Radiation Protection Protocol Builder',
          "An X-ray Manager's Keys to Success",
          'Inspection Reports',
          'Training Reports',
        ].map(item => <li key={item}>{item}</li>)}
        <li className="hub-more">and more</li>
      </ul>
      <p style={{ fontSize: '13px', color: '#4a6d8c', lineHeight: '1.6', margin: '12px 0 0' }}>
        X-ray dealers use the same record as a book of business: the clinics you service, their registrations, and the facilities you refer.
      </p>
    </div>

    {/* Pricing CTA */}
    <div style={{ background: '#0d2d5e', borderRadius: '12px', padding: '24px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '24px', flexWrap: 'wrap', marginBottom: '20px' }}>
      <div>
        <p style={{ color: '#fff', fontSize: '17px', fontWeight: '600', marginBottom: '6px' }}>The trial sets the clinic up. Membership keeps it ready.</p>
        <p style={{ color: '#8bb4d4', fontSize: '13px', lineHeight: '1.6', maxWidth: '520px' }}>
          Fourteen days walks a manager through the state requirements. After that, the record stays: documents in one place, reminders before important dates, official forms at hand, coaching for a newer manager, and a history of renewals and certifications. $49 a month. A card is required. You are not billed until the trial ends. Cancel anytime.
        </p>
      </div>
      <div style={{ display: 'flex', gap: '10px', flexShrink: 0 }}>
        <a href="/get-started" style={{ background: '#fff', color: '#0d2d5e', fontSize: '13px', fontWeight: '600', padding: '10px 24px', borderRadius: '8px', textDecoration: 'none', whiteSpace: 'nowrap' }}>
          Start the 14-day trial
        </a>
        <a href="/login" style={{ background: 'transparent', color: '#8bb4d4', fontSize: '13px', padding: '10px 20px', borderRadius: '8px', textDecoration: 'none', border: '1px solid rgba(255,255,255,0.2)', whiteSpace: 'nowrap' }}>
          Sign in
        </a>
      </div>
    </div>

    {/* Trust signals */}
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
      {[
        { stat: '862+', label: 'Regulation records', sub: 'Across all 50 states' },
        { stat: '48', label: 'State agencies', sub: 'With direct contact info' },
        { stat: '100s', label: 'State forms', sub: 'Pre-identified for your state' },
      ].map(item => (
        <div key={item.stat} style={{ background: '#fff', border: '1px solid #dce8f5', borderRadius: '10px', padding: '16px', textAlign: 'center' }}>
          <p style={{ fontSize: '26px', fontWeight: '500', color: '#0d2d5e', marginBottom: '4px' }}>{item.stat}</p>
          <p style={{ fontSize: '13px', fontWeight: '500', color: '#1a5fa8', marginBottom: '2px' }}>{item.label}</p>
          <p style={{ fontSize: '11px', color: '#a8a39c' }}>{item.sub}</p>
        </div>
      ))}
    </div>

  </div>
)}

      </div>

    </div>
  )
}