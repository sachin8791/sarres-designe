import { getActiveSystemPrompt } from './prompts'

/**
 * Gemini API Integration for Jhalak AI using Nano Banana models
 *
 * Models supported:
 * - google/gemini-2.5-flash-image (Gemini 2.5 Flash Image - Nano Banana)
 * - google/google/gemini-3-pro-image-preview (Gemini 3 Pro Image Preview - Nano Banana Pro)
 *
 * Setup Instructions:
 * 1. Get your Gemini API key from Google AI Studio
 * 2. Add to .env.local:
 *    GEMINI_API_KEY=your-api-key
 */

export const DEFAULT_SYSTEM_PROMPT = `You are a virtual fashion stylist. Analyze these two images: the first is a person, the second is a garment. Generate an image showing how the person would look wearing that garment. The image should show the person with the garment properly fitted, matching colors, patterns, and fabric texture. Create a realistic virtual try-on visualization.`

export type GeminiModel = 'google/gemini-2.5-flash-image' | 'google/gemini-3-pro-image-preview'

export const GEMINI_MODELS = {
  FLASH_IMAGE: 'google/gemini-2.5-flash-image' as const,
  NANO_BANANA_PRO: 'google/gemini-3-pro-image-preview' as const,
}

// Valid model names for validation
const VALID_MODELS: readonly GeminiModel[] = [
  GEMINI_MODELS.FLASH_IMAGE,
  GEMINI_MODELS.NANO_BANANA_PRO,
] as const

/**
 * Validates and normalizes a model name, falling back to default if invalid
 */
export function validateModel(model: string | null | undefined): GeminiModel {
  if (!model) {
    return GEMINI_MODELS.FLASH_IMAGE
  }
  
  // Check if it's a valid model
  if (VALID_MODELS.includes(model as GeminiModel)) {
    return model as GeminiModel
  }
  
  // Handle legacy/incorrect model names
  const normalizedModel = model.toLowerCase().trim()
  
  // Map common incorrect names to valid ones
  if (normalizedModel.includes('nano-banana-pro') || normalizedModel.includes('banana-pro')) {
    console.warn(`Invalid model name "${model}" detected, using ${GEMINI_MODELS.NANO_BANANA_PRO} instead`)
    return GEMINI_MODELS.NANO_BANANA_PRO
  }
  
  if (normalizedModel.includes('flash') || normalizedModel.includes('nano-banana')) {
    console.warn(`Invalid model name "${model}" detected, using ${GEMINI_MODELS.FLASH_IMAGE} instead`)
    return GEMINI_MODELS.FLASH_IMAGE
  }
  
  // Default fallback
  console.warn(`Unknown model name "${model}" detected, using default ${GEMINI_MODELS.FLASH_IMAGE}`)
  return GEMINI_MODELS.FLASH_IMAGE
}

interface GeminiInlineImagePart {
  inlineData: {
    mimeType: string
    data: string
  }
}

interface GeminiFilePart {
  file_data: {
    mime_type: string
    file_uri: string
  }
}

interface GeminiTextPart {
  text: string
}

type GeminiPart = GeminiInlineImagePart | GeminiTextPart | GeminiFilePart

interface GeminiContent {
  role: 'user' | 'model'
  parts: GeminiPart[]
}

interface GeminiRequest {
  contents: GeminiContent[]
  generationConfig?: {
    temperature?: number
    maxOutputTokens?: number
  }
}

interface GeminiResponse {
  candidates: Array<{
    content: {
      parts: Array<{
        text?: string
        inlineData?: {
          mimeType: string
          data: string
        }
      }>
    }
    finishReason: string
  }>
  usageMetadata?: {
    promptTokenCount: number
    candidatesTokenCount: number
    totalTokenCount: number
  }
}

interface GeminiError {
  error: {
    code: number
    message: string
    status: string
  }
}

export class GeminiAPIError extends Error {
  constructor(message: string, public details?: unknown) {
    super(message)
    this.name = 'GeminiAPIError'
  }
}

export async function generateVirtualTryOn(
  modelImageBase64: string,
  sareeImageBase64: string,
  model: GeminiModel | string = GEMINI_MODELS.FLASH_IMAGE,
  apiKey?: string
): Promise<string> {
  // Use provided API key or fall back to environment variable
  const finalApiKey = apiKey || process.env.GEMINI_API_KEY

  if (!finalApiKey) {
    throw new GeminiAPIError('API key is required. Please provide an API key or set GEMINI_API_KEY environment variable.')
  }

  // Validate and normalize the model name
  const validatedModel = validateModel(model)
  
  console.log('🚀 Starting virtual try-on generation with Gemini API...')
  if (model !== validatedModel) {
    console.log(`Model corrected: "${model}" -> "${validatedModel}"`)
  }
  console.log(`Using model: ${validatedModel}`)

  const parseBase64Image = (input: string) => {
    // Supports plain base64 strings or data URLs
    const dataUrlMatch = input.match(/^data:([^;]+);base64,(.+)$/)
    if (dataUrlMatch && dataUrlMatch[2]) {
      return {
        mimeType: dataUrlMatch[1] || 'image/jpeg',
        base64Data: dataUrlMatch[2],
      }
    }
    // Fallback: assume input is raw base64 JPEG
    return {
      mimeType: 'image/jpeg',
      base64Data: input,
    }
  }

  const uploadToGemini = async (base64: string, mimeType: string) => {
    const uploadUrl = `https://generativelanguage.googleapis.com/upload/v1beta/files?uploadType=media&key=${finalApiKey}`
    const binary = Buffer.from(base64, 'base64')

    const response = await fetch(uploadUrl, {
      method: 'POST',
      headers: {
        'Content-Type': mimeType,
      },
      body: binary,
    })

    if (!response.ok) {
      const errText = await response.text().catch(() => '')
      throw new GeminiAPIError(
        `Gemini file upload failed: ${response.status} ${response.statusText} - ${errText || 'Unknown error'}`,
      )
    }

    const uploadResult = await response.json().catch(() => null)
    const fileUri = uploadResult?.file?.uri || uploadResult?.file_uri
    if (!fileUri) {
      throw new GeminiAPIError('Gemini file upload succeeded but no file URI was returned', uploadResult)
    }

    return { fileUri, mimeType }
  }

  try {
    // Upload images to Gemini files API to avoid huge inline payloads
    const [{ base64Data: modelBase64, mimeType: modelMime }, { base64Data: sareeBase64, mimeType: sareeMime }] = [
      parseBase64Image(modelImageBase64),
      parseBase64Image(sareeImageBase64),
    ]

    const [modelUpload, sareeUpload] = await Promise.all([
      uploadToGemini(modelBase64, modelMime),
      uploadToGemini(sareeBase64, sareeMime),
    ])

    // Get the active system prompt
    const systemPrompt = await getActiveSystemPrompt()
    
    // Prepare the content for Gemini API using file_data references
    const contents: GeminiContent[] = [
      {
        role: 'user',
        parts: [
          {
            text: systemPrompt
          },
          {
            file_data: {
              mime_type: modelUpload.mimeType,
              file_uri: modelUpload.fileUri,
            },
          },
          {
            file_data: {
              mime_type: sareeUpload.mimeType,
              file_uri: sareeUpload.fileUri,
            },
          },
        ]
      }
    ]

    const requestBody: GeminiRequest = {
      contents,
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 2048
      }
    }

    console.log('📡 Sending request to Gemini API...')
    console.log('🔑 Using API key (first 10 chars):', finalApiKey.substring(0, 10) + '...')

    // Use Google Gemini API endpoint
    // Note: For Nano Banana models, you may need to use Banana.dev API instead
    // Adjust the endpoint and model names based on your actual API provider
    const modelName = validatedModel.replace('google/', '') // Remove 'google/' prefix if present
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent`

    const response = await fetch(`${apiUrl}?key=${finalApiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    })

    if (!response.ok) {
      const errorData: GeminiError = await response.json().catch(() => ({ error: { code: response.status, message: 'Unknown error', status: 'UNKNOWN' } }))
      console.error('Gemini API error:', errorData)
      throw new GeminiAPIError(
        `Gemini API request failed: ${response.status} ${response.statusText} - ${errorData.error.message}`,
        errorData
      )
    }

    const data: GeminiResponse = await response.json()
    console.log('Gemini API response received')

    if (!data.candidates || data.candidates.length === 0) {
      console.error('No candidates in response:', data)
      throw new GeminiAPIError('No response candidates received from Gemini API', data)
    }

    const candidate = data.candidates[0]
    const parts = candidate.content.parts

    // Check for generated image in response
    for (const part of parts) {
      if (part.inlineData && part.inlineData.data) {
        console.log('Using generated image from Gemini response')
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`
      }
    }

    // If no image, check for text description
    let description = ''
    for (const part of parts) {
      if (part.text) {
        description += part.text + ' '
      }
    }

    if (!description.trim()) {
      console.error('No content in response:', candidate)
      throw new GeminiAPIError('No description or image generated from Gemini API', candidate)
    }

    console.log('🎉 Virtual try-on description generated successfully (no image returned, using placeholder)')

    // Build a placeholder SVG using the description
    const safeSnippet = description.substring(0, 100).replace(/</g, '&lt;').replace(/>/g, '&gt;')
    const svg = `
      <svg width="400" height="600" xmlns="http://www.w3.org/2000/svg">
        <rect width="100%" height="100%" fill="#f3f4f6"/>
        <text x="50%" y="40%" text-anchor="middle" font-family="Arial" font-size="18" fill="#374151">
          Virtual Try-On Analysis Complete
        </text>
        <text x="50%" y="60%" text-anchor="middle" font-family="Arial" font-size="14" fill="#6b7280">
          ${safeSnippet}...
        </text>
      </svg>
    `.trim()

    // Encode SVG to base64
    const svgBase64 =
      typeof window === 'undefined'
        ? Buffer.from(svg).toString('base64')
        : window.btoa(unescape(encodeURIComponent(svg)))

    return `data:image/svg+xml;base64,${svgBase64}`

  } catch (error) {
    console.error('💥 Virtual try-on generation failed:', error)

    if (error instanceof GeminiAPIError) {
      throw error
    }

    throw new GeminiAPIError(
      `Failed to generate virtual try-on: ${error instanceof Error ? error.message : 'Unknown error'}`,
      error
    )
  }
}

// Helper function to convert File to base64
export async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result as string
      // Remove the data URL prefix (e.g., "data:image/jpeg;base64,")
      const base64 = result.split(',')[1]
      resolve(base64)
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

