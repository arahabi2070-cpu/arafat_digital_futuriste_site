import * as Sentry from '@sentry/nextjs'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET() {
  const eventId = Sentry.captureException(
    new Error('Test Sentry ADF vitrine 2026-12-24')
  )
  await Sentry.flush(5000)
  return NextResponse.json({ ok: true, eventId })
}
