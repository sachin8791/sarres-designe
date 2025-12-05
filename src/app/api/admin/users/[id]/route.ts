import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { hash } from 'bcryptjs'

// GET - Get user details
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
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        shopName: true,
        role: true,
        apiKey: true,
        model: true,
        createdAt: true,
        updatedAt: true,
      } as unknown as {
        id: boolean
        email: boolean
        name: boolean
        shopName: boolean
        role: boolean
        apiKey: boolean
        model: boolean
        createdAt: boolean
        updatedAt: boolean
      }
    })

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(user)

  } catch (error) {
    console.error('Failed to fetch user:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// PUT - Update user
export async function PUT(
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
    const { shopName, email, password, apiKey, model } = await request.json()

    // Build update data object
    const updateData: {
      shopName?: string
      name?: string
      email?: string
      password?: string
      apiKey?: string
      model?: string
    } = {}

    if (shopName !== undefined) {
      updateData.shopName = shopName
      updateData.name = shopName // Also update name
    }

    if (email !== undefined) {
      // Check if email is already taken by another user
      const existingUser = await prisma.user.findUnique({
        where: { email }
      })

      if (existingUser && existingUser.id !== id) {
        return NextResponse.json(
          { error: 'Email already in use by another user' },
          { status: 400 }
        )
      }

      updateData.email = email
    }

    if (password !== undefined && password.trim() !== '') {
      updateData.password = await hash(password, 12)
    }

    if (apiKey !== undefined) {
      updateData.apiKey = apiKey
    }

    if (model !== undefined) {
      updateData.model = model
    }

    const user = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        email: true,
        name: true,
        shopName: true,
        role: true,
        apiKey: true,
        model: true,
        createdAt: true,
        updatedAt: true,
      } as unknown as {
        id: boolean
        email: boolean
        name: boolean
        shopName: boolean
        role: boolean
        apiKey: boolean
        model: boolean
        createdAt: boolean
        updatedAt: boolean
      }
    })

    return NextResponse.json({
      user,
      message: 'User updated successfully'
    })

  } catch (error) {
    console.error('Failed to update user:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

