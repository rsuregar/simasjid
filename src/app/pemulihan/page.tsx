import { notFound } from 'next/navigation'
import { tokenPemulihanValid } from '#/lib/auth/pesan-pemulihan'
import { PemulihanClient } from './PemulihanClient'

export const dynamic = 'force-dynamic'

export default function PemulihanPage() {
  // Tanpa PEMULIHAN_TOKEN halaman ini dianggap tidak ada.
  if (!tokenPemulihanValid(process.env.PEMULIHAN_TOKEN)) notFound()
  return <PemulihanClient />
}
