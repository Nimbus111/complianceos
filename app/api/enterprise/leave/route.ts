import { createClient } from '@/lib/supabase/server'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const jar = await cookies()
  const home = jar.get('cos_org_return')?.value
  if (user && home) {
    await supabase.from('profiles').update({ org_id: home }).eq('id', user.id)
  }
  jar.delete('cos_org_return')
  return NextResponse.redirect(new URL('/dashboard', request.url), 303)
}
