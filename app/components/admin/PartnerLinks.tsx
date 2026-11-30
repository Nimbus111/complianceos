'use client'
import { useState } from 'react'

export type PartnerLinkRow = {
  id: string
  name: string
  referral_code: string
  referral_url: string
  kind: string
}

export default function PartnerLinks({ partners }: { partners: PartnerLinkRow[] }) {
  const [copied, setCopied] = useState('')

  const copy = async (url: string) => {
    await navigator.clipboard.writeText(url)
    setCopied(url)
    setTimeout(() => setCopied(''), 2000)
  }

  return (
    <div style={{ background: '#fff', border: '1px solid #dce8f5', borderRadius: '12px', marginTop: '24px', overflow: 'hidden' }}>
      <div style={{ padding: '14px 20px', background: '#0d2d5e' }}>
        <p style={{ fontSize: '13px', fontWeight: '500', color: '#fff', margin: 0 }}>Partner referral links</p>
      </div>
      <div style={{ padding: '16px 20px 8px' }}>
        <p style={{ fontSize: '13px', color: '#4a6d8c', margin: '0 0 14px', lineHeight: 1.6 }}>
          Every dealer has one link, whether they pay for their own account or you added them as a permanent partner.
          A clinic that signs up through the link is recorded under that partner, so you can see what to pay when the clinic’s card is charged.
        </p>
      </div>
      {partners.length === 0 ? (
        <p style={{ fontSize: '13px', color: '#827d76', padding: '0 20px 20px' }}>No partners yet. Add a permanent partner above, or a dealer who subscribes will appear here.</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ background: '#f0f4f8' }}>
                {['Partner', 'Account', 'Referral link', ''].map(h => (
                  <th key={h || 'copy'} style={{ padding: '10px 16px', textAlign: 'left', color: '#4a6d8c', fontWeight: '500', borderBottom: '1px solid #dce8f5' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {partners.map(p => (
                <tr key={p.id} style={{ borderBottom: '1px solid #f4f7fb' }}>
                  <td style={{ padding: '12px 16px', color: '#0d2d5e', fontWeight: '500', whiteSpace: 'nowrap' }}>{p.name}</td>
                  <td style={{ padding: '12px 16px', color: '#4a6d8c', whiteSpace: 'nowrap' }}>{p.kind}</td>
                  <td style={{ padding: '12px 16px', color: '#1a5fa8', wordBreak: 'break-all' }}>{p.referral_url}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <button onClick={() => copy(p.referral_url)}
                      style={{ padding: '6px 12px', background: copied === p.referral_url ? '#edfaf3' : '#f4f7fb', color: copied === p.referral_url ? '#2d6a4f' : '#0d2d5e', border: '1px solid #dce8f5', borderRadius: '8px', fontSize: '12px', cursor: 'pointer', fontFamily: 'inherit' }}>
                      {copied === p.referral_url ? 'Copied' : 'Copy'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
