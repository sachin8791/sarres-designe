import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { startOfDay, endOfDay } from 'date-fns'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const now = new Date()
    const todayStart = startOfDay(now)
    const todayEnd = endOfDay(now)

    // Get total users
    const totalUsers = await prisma.user.count()

    // Get active users today (users who made requests today)
    const activeUsersToday = await prisma.usageRecord.findMany({
      where: {
        date: {
          gte: todayStart,
          lte: todayEnd,
        },
      },
      select: {
        userId: true,
      },
      distinct: ['userId'],
    })

    // Get total requests today
    const todayUsage = await prisma.usageRecord.aggregate({
      where: {
        date: {
          gte: todayStart,
          lte: todayEnd,
        },
      },
      _sum: {
        requests: true,
      },
    })

    // Get total requests all time
    const totalUsage = await prisma.usageRecord.aggregate({
      _sum: {
        requests: true,
      },
    })

    // Get hourly breakdown for today
    const hourlyRecords = await prisma.usageRecord.findMany({
      where: {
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
      hourlyBreakdown[record.hour] += record.requests
    })

    // Get user stats with proper request counts
    const userStats = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        shopName: true,
        email: true,
        usageRecords: {
          select: {
            requests: true,
            date: true,
          },
        },
        updatedAt: true,
      },
    })

    const formattedUserStats = userStats.map(user => {
      // Calculate today's requests
      const todayRequests = user.usageRecords
        .filter(record => {
          const recordDate = new Date(record.date)
          return recordDate >= todayStart && recordDate <= todayEnd
        })
        .reduce((sum, record) => sum + record.requests, 0)

      // Calculate total requests
      const totalRequests = user.usageRecords.reduce((sum, record) => sum + record.requests, 0)

      // Get last active date from usage records
      const lastUsageRecord = user.usageRecords
        .filter(r => r.requests > 0)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0]
      
      const lastActive = lastUsageRecord 
        ? new Date(lastUsageRecord.date).toISOString().split('T')[0]
        : user.updatedAt.toISOString().split('T')[0]

      return {
        id: user.id,
        name: user.name || user.shopName || 'Unknown',
        shopName: user.shopName || '',
        email: user.email,
        requestsToday: todayRequests,
        totalRequests,
        lastActive,
      }
    }).sort((a, b) => b.requestsToday - a.requestsToday)

    return NextResponse.json({
      totalUsers,
      activeUsers: activeUsersToday.length,
      todayRequests: todayUsage._sum.requests || 0,
      totalRequests: totalUsage._sum.requests || 0,
      userStats: formattedUserStats,
      hourlyBreakdown,
    })

  } catch (error) {
    console.error('Failed to fetch admin stats:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
