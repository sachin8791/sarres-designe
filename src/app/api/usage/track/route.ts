import { NextResponse } from 'next/server'
import { trackUsage } from '@/lib/usageTracker'

export async function POST(request: Request) {
  try {
    const { userId, requestsCount = 1 } = await request.json()

    if (!userId || typeof userId !== 'string') {
      return NextResponse.json(
        { error: 'Missing or invalid userId' },
        { status: 400 }
      )
    }

    await trackUsage(userId, requestsCount)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to track usage via API route:', error)
    return NextResponse.json(
      { error: 'Failed to track usage' },
      { status: 500 }
    )
  }
}


