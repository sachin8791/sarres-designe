import { prisma } from '@/lib/prisma'

export async function trackUsage(userId: string, requestsCount: number = 1) {
  try {
    const now = new Date()
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const hour = now.getHours()

    // Upsert usage record for today
    await prisma.usageRecord.upsert({
      where: {
        userId_date_hour: {
          userId,
          date,
          hour,
        },
      },
      update: {
        requests: {
          increment: requestsCount,
        },
      },
      create: {
        userId,
        date,
        hour,
        requests: requestsCount,
      },
    })

    // Update user's total requests count
    await prisma.user.update({
      where: { id: userId },
      data: {
        totalRequests: {
          increment: requestsCount,
        },
      },
    })

  } catch (error) {
    console.error('Failed to track usage:', error)
    // Don't throw error to avoid breaking the main flow
  }
}

export async function getUserUsageToday(userId: string): Promise<number> {
  try {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const result = await prisma.usageRecord.aggregate({
      where: {
        userId,
        date: {
          gte: today,
        },
      },
      _sum: {
        requests: true,
      },
    })

    return result._sum.requests || 0
  } catch (error) {
    console.error('Failed to get user usage today:', error)
    return 0
  }
}
