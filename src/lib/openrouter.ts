/**
 * OpenRouter API Integration for Virtual Saree Try-On using Gemini 3 Pro
 *
 * Setup Instructions:
 * 1. Sign up at https://openrouter.ai
 * 2. Get your API key from the dashboard
 * 3. Add to .env.local:
 *    OPENROUTER_API_KEY=your-api-key
 *
 * Model: google/gemini-3-pro-image-preview
 * Supports vision capabilities for image analysis and generation
 */

interface OpenRouterImageObject {
  image_url: {
    url: string // base64 data URL or hosted URL
  }
}

interface OpenRouterToolCall {
  id: string
  type: string
  function: {
    name: string
    arguments: string
  }
}

interface OpenRouterMessage {
  role: string
  // For some models this is a string, for others it can be an array of parts.
  content?: string | Array<{ type: string; text?: string }>
  tool_calls?: OpenRouterToolCall[]
  // Image-capable models may also return generated images here.
  images?: OpenRouterImageObject[]
  // Gemini models may return reasoning content separately
  reasoning?: string
  refusal?: string | null
}

interface OpenRouterResponse {
  id: string
  object: string
  created: number
  model: string
  choices: Array<{
    index: number
    message: OpenRouterMessage
    finish_reason: string
  }>
  usage: {
    prompt_tokens: number
    completion_tokens: number
    total_tokens: number
  }
}

interface OpenRouterError {
  error: {
    message: string
    type: string
    code?: number
  }
}

export class OpenRouterAPIError extends Error {
  constructor(message: string, public details?: unknown) {
    super(message)
    this.name = 'OpenRouterAPIError'
  }
}

export async function generateVirtualTryOn(
  modelImageBase64: string,
  sareeImageBase64: string,
  apiKey?: string
): Promise<string> {
  // Use provided API key or fall back to environment variable
  const finalApiKey = apiKey || process.env.OPENROUTER_API_KEY

  if (!finalApiKey) {
    throw new OpenRouterAPIError('API key is required. Please provide an API key or set OPENROUTER_API_KEY environment variable.')
  }

  console.log('🚀 Starting virtual try-on generation with OpenRouter Gemini 3 Pro...')

  try {
    // Prepare the messages for OpenRouter API
    const messages = [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: "You are a virtual fashion stylist. Analyze these two images: the first is a person, the second is a saree. Generate an image showing how the person would look wearing that saree. The image should show the person with the saree draped properly, matching colors, patterns, and fabric texture. Create a realistic virtual try-on visualization."
          },
          {
            type: "image_url",
            image_url: {
              url: `data:image/jpeg;base64,${modelImageBase64}`,
              detail: "high"
            }
          },
          {
            type: "image_url",
            image_url: {
              url: `data:image/jpeg;base64,${sareeImageBase64}`,
              detail: "high"
            }
          }
        ]
      }
    ]

    console.log('📡 Sending request to OpenRouter API...')
    console.log('🔑 Using API key (first 10 chars):', finalApiKey.substring(0, 10) + '...')

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${finalApiKey}`,
        'Content-Type': 'application/json',
        'X-Title': 'Virtual Saree Try-On App'
      },
      body: JSON.stringify({
        model: "google/gemini-3-pro-image-preview",
        messages: messages,
        modalities: ['image', 'text'], // Required for image generation models
        max_tokens: 1000,
        temperature: 0.7
      }),
    })

    if (!response.ok) {
      const errorData: OpenRouterError = await response.json().catch(() => ({ error: { message: 'Unknown error' } }))
      console.error('❌ OpenRouter API error:', errorData)
      throw new OpenRouterAPIError(
        `OpenRouter API request failed: ${response.status} ${response.statusText} - ${errorData.error.message}`,
        errorData
      )
    }

    const data: OpenRouterResponse = await response.json()
    console.log('✅ OpenRouter API response received')

    if (!data.choices || data.choices.length === 0) {
      console.error('❌ No choices in response:', data)
      throw new OpenRouterAPIError('No response choices received from OpenRouter API', data)
    }

    const choice = data.choices[0]
    const message = choice.message

    // 1) Prefer a generated image if the model returned one (per OpenRouter docs for image models)
    if (Array.isArray(message.images) && message.images.length > 0) {
      const imageUrl = message.images[0]?.image_url?.url
      if (imageUrl) {
        console.log('🖼 Using generated image from OpenRouter response')
        return imageUrl
      }
    }

    // 2) Otherwise, fall back to textual content and build a simple placeholder image
    let description = ''
    if (typeof message.content === 'string') {
      description = message.content
    } else if (Array.isArray(message.content)) {
      description = message.content
        .map((part) => part.text || '')
        .join(' ')
        .trim()
    }

    // 3) If content is empty, check reasoning (Gemini models sometimes put content here)
    if (!description && message.reasoning) {
      description = message.reasoning
      console.log('📝 Using reasoning content from response')
    }

    if (!description) {
      console.error('❌ No content, images, or reasoning in response:', choice)
      throw new OpenRouterAPIError('No description generated from OpenRouter API', choice)
    }

    console.log('🎉 Virtual try-on description generated successfully (no image returned, using placeholder)')

    // Build a very small inline SVG placeholder using the description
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

    // Encode SVG to base64 in a way that works in both browser and Node
    const svgBase64 =
      typeof window === 'undefined'
        ? Buffer.from(svg).toString('base64')
        : window.btoa(unescape(encodeURIComponent(svg)))

    return `data:image/svg+xml;base64,${svgBase64}`

  } catch (error) {
    console.error('💥 Virtual try-on generation failed:', error)

    if (error instanceof OpenRouterAPIError) {
      throw error
    }

    throw new OpenRouterAPIError(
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
