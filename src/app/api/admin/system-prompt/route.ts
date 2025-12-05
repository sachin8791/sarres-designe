import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { DEFAULT_SYSTEM_PROMPT } from '@/lib/gemini'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Get the active system prompt
    let systemPrompt = await prisma.systemPrompt.findFirst({
      where: { isActive: true },
      orderBy: { updatedAt: 'desc' },
    })

    // If no prompt exists, create a default one
    if (!systemPrompt) {
      systemPrompt = await prisma.systemPrompt.create({
        data: {
          prompt: DEFAULT_SYSTEM_PROMPT,
          isActive: true,
          updatedBy: 'system'
        }
      })
    }

    return NextResponse.json({
      prompt: systemPrompt.prompt
    })

  } catch (error) {
    console.error('Failed to fetch system prompt:', error)
    return NextResponse.json(
      { 
        error: 'Failed to load system prompt',
        prompt: DEFAULT_SYSTEM_PROMPT // Return default prompt on error
      },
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

    const { prompt } = await request.json()

    if (typeof prompt !== 'string' || !prompt.trim()) {
      return NextResponse.json(
        { error: 'Prompt is required' },
        { status: 400 }
      )
    }

    // Deactivate all existing prompts
    await prisma.systemPrompt.updateMany({
      where: { isActive: true },
      data: { isActive: false },
    })

    // Create new active prompt
    const newPrompt = await prisma.systemPrompt.create({
      data: {
        prompt: prompt.trim(),
        isActive: true,
        updatedBy: session.user.email || 'system',
      },
    })

    return NextResponse.json({
      success: true,
      prompt: newPrompt.prompt,
    })

  } catch (error) {
    console.error('Failed to save system prompt:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
