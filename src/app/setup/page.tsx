import { redirect } from 'next/navigation'
import { db } from '#/lib/db/client'
import { sudahSetup } from '#/lib/setup/setup'
import { SetupClient } from './SetupClient'

export const dynamic = 'force-dynamic'

export default async function SetupPage() {
  // Tidak ada cara membuat admin kedua lewat setup.
  if (await sudahSetup(db)) redirect('/masuk')
  return <SetupClient />
}
