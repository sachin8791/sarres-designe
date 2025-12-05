import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { hash } from 'bcryptjs'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { shopName, email, password, apiKey, model } = await request.json()

    // Validate input
    if (!shopName || !email || !password || !apiKey) {
      return NextResponse.json(
        { error: 'Missing required fields: shopName, email, password, and apiKey are required' },
        { status: 400 }
      )
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    })

    if (existingUser) {
      return NextResponse.json(
        { error: 'User with this email already exists' },
        { status: 400 }
      )
    }

    // Hash password
    const hashedPassword = await hash(password, 12)

    // Create user
    const userData = {
      email,
      name: shopName,
      shopName,
      password: hashedPassword,
      apiKey,
      model: model || 'google/gemini-2.5-flash-image',
      role: 'USER',
    } as unknown as Parameters<typeof prisma.user.create>[0]['data']
    
    const user = await prisma.user.create({
      data: userData,
      select: {
        id: true,
        email: true,
        name: true,
        shopName: true,
        role: true,
        createdAt: true,
      }
    })

    return NextResponse.json({
      user,
      message: 'User created successfully'
    })

  } catch (error) {
    console.error('Failed to create user:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

