import { sql } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '#/lib/db/client'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    await db.execute(sql`select 1`)
    return NextResponse.json(
      { ok: true, status: 'sehat', waktu: new Date().toISOString() },
      {
        status: 200,
        headers: { 'Cache-Control': 'no-store' },
      },
    )
  } catch {
    return NextResponse.json(
      { ok: false, status: 'galat', waktu: new Date().toISOString() },
      {
        status: 503,
        headers: { 'Cache-Control': 'no-store' },
      },
    )
  }
}
