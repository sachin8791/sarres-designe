import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const prompts = await prisma.presetPrompt.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    })

    return NextResponse.json(prompts)

  } catch (error) {
    console.error('Failed to fetch prompts:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { name, prompt, userId } = await request.json()

    if (!name || !prompt) {
      return NextResponse.json(
        { error: 'Name and prompt are required' },
        { status: 400 }
      )
    }

    // Check if prompt name already exists for this user
    if (userId) {
      const existingPrompt = await prisma.presetPrompt.findFirst({
        where: {
          userId,
          name,
        },
      })

      if (existingPrompt) {
        return NextResponse.json(
          { error: 'A prompt with this name already exists for this user' },
          { status: 400 }
        )
      }
    }

    const newPrompt = await prisma.presetPrompt.create({
      data: {
        name,
        prompt,
        userId: userId || null,
      },
    })

    return NextResponse.json(newPrompt)

  } catch (error) {
    console.error('Failed to create prompt:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
