import type { MetadataRoute } from 'next'
import { US_STATES, stateSlug } from '@/lib/us-states'

const base = 'https://app.theradiologycoach.com'

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: base, changeFrequency: 'weekly', priority: 1 },
    { url: `${base}/pricing`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${base}/about`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${base}/requirements`, changeFrequency: 'monthly', priority: 0.7 },
    ...US_STATES.map(name => ({
      url: `${base}/requirements/${stateSlug(name)}`,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
  ]
}
