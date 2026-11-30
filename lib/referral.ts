type Db = {
  from: (table: string) => any
}

export function generateReferralCode(companyName: string): string {
  const prefix = (companyName || 'PART')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 4)
    .padEnd(4, 'X')
  const suffix = Math.random().toString(36).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4).padEnd(4, '0')
  return `${prefix}-${suffix}`
}

export function referralUrl(code: string) {
  return `https://app.theradiologycoach.com/signup?ref=${encodeURIComponent(code)}`
}

export async function ensureOrgReferralCode(db: Db, orgId: string) {
  const { data: org } = await db
    .from('organizations')
    .select('id, name, org_type, referral_code')
    .eq('id', orgId)
    .single()
  if (!org || org.org_type !== 'service_provider') return null
  if (org.referral_code) return org.referral_code as string
  const code = await uniqueReferralCode(db, org.name || 'Partner')
  const { error } = await db.from('organizations').update({ referral_code: code }).eq('id', orgId)
  if (error) return null
  return code
}

export async function uniqueReferralCode(db: Db, companyName: string) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const code = generateReferralCode(companyName)
    const { data } = await db.from('organizations').select('id').eq('referral_code', code).maybeSingle()
    if (!data) return code
  }
  return generateReferralCode(companyName)
}
