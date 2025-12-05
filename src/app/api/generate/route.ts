import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { generateVirtualTryOn, GeminiAPIError, validateModel, type GeminiModel } from '@/lib/gemini'

// Fallback API key
const FALLBACK_API_KEY = process.env.GEMINI_API_KEY || ""

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Get user's API key and model from database
    // Note: Using type assertion because Prisma client types may be out of sync
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    }) as { apiKey: string | null; email: string; role: string; model: string | null } | null

    const { modelImageBase64, sareeImageBase64 } = await request.json()

    if (!modelImageBase64 || !sareeImageBase64) {
      return NextResponse.json(
        { error: 'Missing required fields: modelImageBase64 and sareeImageBase64' },
        { status: 400 }
      )
    }

    // Determine which API key and model to use
    const apiKeyToUse = user?.apiKey || FALLBACK_API_KEY
    const usingFallback = !user?.apiKey
    // Validate and normalize the model to ensure it's valid
    const modelToUse: GeminiModel = validateModel(user?.model ?? null)

    // Print API key and model to terminal for verification
    console.log('='.repeat(60))
    console.log(`🔑 User: ${user?.email || 'Unknown'}`)
    console.log(`🔑 Role: ${user?.role || 'Unknown'}`)
    console.log(`🤖 Model: ${modelToUse}`)
    if (user?.apiKey) {
      console.log(`🔑 User API Key (full): ${user.apiKey}`)
      console.log(`🔑 User API Key (first 20 chars): ${user.apiKey.substring(0, 20)}...`)
      console.log(`🔑 User API Key (last 10 chars): ...${user.apiKey.substring(user.apiKey.length - 10)}`)
    } else {
      console.log(`⚠️  No user API key found, using fallback`)
    }
    console.log(`🔑 Using API Key (full): ${apiKeyToUse}`)
    console.log(`🔑 Using API Key (first 20 chars): ${apiKeyToUse.substring(0, 20)}...`)
    console.log(`🔑 Using API Key (last 10 chars): ...${apiKeyToUse.substring(apiKeyToUse.length - 10)}`)
    console.log(`🔑 Fallback: ${usingFallback ? 'YES' : 'NO'}`)
    console.log('='.repeat(60))

    // Try to generate with user's API key and model (or fallback)
    try {
      const resultImage = await generateVirtualTryOn(
        modelImageBase64,
        sareeImageBase64,
        modelToUse,
        apiKeyToUse
      )

      return NextResponse.json({
        resultImage,
        success: true,
        usedFallback: usingFallback
      })
    } catch (error) {
      // If user's API key failed and we haven't tried fallback yet, retry with fallback
      if (!usingFallback && user?.apiKey && error instanceof GeminiAPIError) {
        console.log('⚠️  User API key failed, retrying with fallback API key...')
        
        try {
          const resultImage = await generateVirtualTryOn(
            modelImageBase64,
            sareeImageBase64,
            modelToUse,
            FALLBACK_API_KEY
          )

          console.log('✅ Fallback API key succeeded')
          return NextResponse.json({
            resultImage,
            success: true,
            usedFallback: true,
            warning: 'User API key failed, used fallback API key'
          })
        } catch (fallbackError) {
          console.error('❌ Fallback API key also failed:', fallbackError)
          throw error // Throw original error
        }
      }
      
      // Re-throw if we already tried fallback or if it's a different error
      throw error
    }

  } catch (error) {
    console.error('Generation failed:', error)
    return NextResponse.json(
      { 
        error: error instanceof Error ? error.message : 'Failed to generate virtual try-on',
        details: error instanceof Error ? error.stack : undefined
      },
      { status: 500 }
    )
  }
}

