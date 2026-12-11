import { redirect } from 'next/navigation'
import { db } from '#/lib/db/client'
import { sudahSetup } from '#/lib/setup/setup'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  if (!(await sudahSetup(db))) redirect('/setup')
  redirect('/admin')
}
