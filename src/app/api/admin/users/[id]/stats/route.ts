import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { startOfDay, startOfWeek, startOfMonth, endOfDay } from 'date-fns'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { id } = await params
    const userId = id
    const now = new Date()

    // Verify user exists
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, shopName: true, name: true }
    })

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    // Get today's usage
    const todayStart = startOfDay(now)
    const todayEnd = endOfDay(now)

    const todayUsage = await prisma.usageRecord.aggregate({
      where: {
        userId,
        date: {
          gte: todayStart,
          lte: todayEnd,
        },
      },
      _sum: {
        requests: true,
      },
    })

    // Get this week's usage
    const weekStart = startOfWeek(now)

    const weekUsage = await prisma.usageRecord.aggregate({
      where: {
        userId,
        date: {
          gte: weekStart,
        },
      },
      _sum: {
        requests: true,
      },
    })

    // Get this month's usage
    const monthStart = startOfMonth(now)

    const monthUsage = await prisma.usageRecord.aggregate({
      where: {
        userId,
        date: {
          gte: monthStart,
        },
      },
      _sum: {
        requests: true,
      },
    })

    // Get all-time usage
    const allTimeUsage = await prisma.usageRecord.aggregate({
      where: {
        userId,
      },
      _sum: {
        requests: true,
      },
    })

    // Get today's hourly breakdown
    const hourlyRecords = await prisma.usageRecord.findMany({
      where: {
        userId,
        date: {
          gte: todayStart,
          lte: todayEnd,
        },
      },
    })

    const hourlyBreakdown: Record<number, number> = {}
    for (let hour = 0; hour < 24; hour++) {
      hourlyBreakdown[hour] = 0
    }

    hourlyRecords.forEach(record => {
      hourlyBreakdown[record.hour] = record.requests
    })

    // Get last active date
    const lastUsageRecord = await prisma.usageRecord.findFirst({
      where: { userId },
      orderBy: { date: 'desc' },
      select: { date: true }
    })

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        shopName: user.shopName || user.name,
      },
      stats: {
        today: todayUsage._sum.requests || 0,
        thisWeek: weekUsage._sum.requests || 0,
        thisMonth: monthUsage._sum.requests || 0,
        allTime: allTimeUsage._sum.requests || 0,
        hourlyBreakdown,
        lastActive: lastUsageRecord?.date || null,
      }
    })

  } catch (error) {
    console.error('Failed to fetch user stats:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

