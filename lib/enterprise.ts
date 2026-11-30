export function locationLimit(...sources: (string | null | undefined)[]): number | null {
  for (const source of sources) {
    const match = source?.match(/locations:(\d+)/)
    if (match) return Number(match[1])
  }
  return null
}

export function locationNote(limit: number) {
  return `locations:${limit}`
}

type Db = {
  from: (table: string) => any
}

export async function createLocation(db: Db, input: {
  enterpriseOrgId: string
  name: string
  state: string
  facilityType: string
  modalities: string[]
  siteLabel?: string
  expiry?: string | null
}) {
  const { data: enterprise, error: enterpriseError } = await db
    .from('organizations')
    .select('id, org_type, subscription_tier, notes')
    .eq('id', input.enterpriseOrgId)
    .single()

  if (enterpriseError || !enterprise) return { error: 'Organization not found.' }
  if (enterprise.org_type !== 'enterprise') return { error: 'That organization is not an enterprise group.' }

  const limit = locationLimit(enterprise.notes, enterprise.subscription_tier)
  const { count } = await db
    .from('enterprise_sites')
    .select('id', { count: 'exact', head: true })
    .eq('enterprise_org_id', input.enterpriseOrgId)

  if (limit !== null && (count || 0) >= limit) {
    return { error: `This organization is limited to ${limit} location${limit === 1 ? '' : 's'}.` }
  }

  const { data: org, error: orgError } = await db
    .from('organizations')
    .insert({
      name: input.name,
      org_type: 'facility',
      subscription_tier: 'professional',
      facility_state: input.state,
      facility_type_name: input.facilityType,
      modality_names: input.modalities,
    })
    .select('id')
    .single()

  if (orgError || !org) return { error: orgError?.message || 'Could not create the location.' }

  const periodEnd = input.expiry || '2099-12-31'
  const { error: subError } = await db.from('subscriptions').insert({
    org_id: org.id,
    stripe_customer_id: 'complimentary',
    stripe_subscription_id: `complimentary_${org.id.slice(0, 8)}`,
    status: 'active',
    current_period_end: periodEnd,
  })
  if (subError) return { error: subError.message }

  const { error: linkError } = await db.from('enterprise_sites').insert({
    enterprise_org_id: input.enterpriseOrgId,
    site_org_id: org.id,
    site_label: input.siteLabel || input.name,
  })
  if (linkError) return { error: linkError.message }

  return { orgId: org.id }
}
