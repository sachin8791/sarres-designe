import { NextRequest, NextResponse } from 'next/server'
import { hash } from 'bcryptjs'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    // Create admin user
    const adminPassword = await hash('admin123', 12)
    const admin = await prisma.user.upsert({
      where: { email: 'admin@example.com' },
      update: {},
      create: {
        email: 'admin@example.com',
        name: 'Admin User',
        password: adminPassword,
        role: 'ADMIN',
      },
    })

    // Create test user
    const userPassword = await hash('user123', 12)
    const user = await prisma.user.upsert({
      where: { email: 'user@example.com' },
      update: {},
      create: {
        email: 'user@example.com',
        name: 'Test User',
        password: userPassword,
        role: 'USER',
      },
    })

    // Create some sample usage data
    const today = new Date()
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)

    // Add usage records for today
    for (let hour = 9; hour <= 17; hour++) {
      await prisma.usageRecord.upsert({
        where: {
          userId_date_hour: {
            userId: user.id,
            date: today,
            hour,
          },
        },
        update: {},
        create: {
          userId: user.id,
          date: today,
          hour,
          requests: Math.floor(Math.random() * 10) + 1,
        },
      })
    }

    // Create sample preset prompts
    await prisma.presetPrompt.upsert({
      where: { id: 'default-portrait' },
      update: {},
      create: {
        userId: user.id,
        id: 'default-portrait',
        name: 'Default Portrait Style',
        prompt: 'Professional portrait photography, high resolution, natural lighting, clean background, focus on face and upper body',
        isActive: true,
      },
    })

    return NextResponse.json({
      success: true,
      message: 'Database initialized successfully!',
      credentials: {
        admin: 'admin@example.com / admin123',
        user: 'user@example.com / user123'
      }
    })

  } catch (error) {
    console.error('Setup error:', error)
    return NextResponse.json(
      { error: 'Setup failed', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
