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

interface OpenRouterResponse {
  id: string
  object: string
  created: number
  model: string
  choices: Array<{
    index: number
    message: {
      role: string
      content: string
      tool_calls?: any[]
    }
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
  constructor(message: string, public details?: any) {
    super(message)
    this.name = 'OpenRouterAPIError'
  }
}

export async function generateVirtualTryOn(
  modelImageBase64: string,
  sareeImageBase64: string
): Promise<string> {
  const apiKey = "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"

  if (!apiKey) {
    throw new OpenRouterAPIError('OPENROUTER_API_KEY environment variable is not set. Please add it to your .env.local file.')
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
            text: "You are a virtual fashion stylist. Given a person's photo and a saree image, create a highly detailed description of how the person would look wearing that saree. Focus on the drape, colors, patterns, and how well they complement each other. Be extremely specific about fabric texture, color matching, and overall aesthetic appeal."
          },
          {
            type: "image_url",
            image_url: {
              url: `data:image/jpeg;base64,${modelImageBase64}`
            }
          },
          {
            type: "image_url",
            image_url: {
              url: `data:image/jpeg;base64,${sareeImageBase64}`
            }
          }
        ]
      }
    ]

    console.log('📡 Sending request to OpenRouter API...')

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': process.env.NEXTAUTH_URL || 'http://localhost:3000',
        'X-Title': 'Virtual Saree Try-On App'
      },
      body: JSON.stringify({
        model: "google/gemini-3-pro-image-preview",
        messages: messages,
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

    const description = data.choices[0].message.content
    if (!description) {
      console.error('❌ No content in response:', data.choices[0])
      throw new OpenRouterAPIError('No description generated from OpenRouter API', data.choices[0])
    }

    console.log('🎉 Virtual try-on description generated successfully!')

    // For now, return a placeholder image with the description as alt text
    // In a real implementation, you might want to:
    // 1. Use a different model that can generate images
    // 2. Use the description with an image generation API like DALL-E or Stable Diffusion
    // 3. Create a composite image by overlaying the saree on the model

    // For demonstration, we'll return a placeholder that indicates the analysis was successful
    return `data:image/svg+xml;base64,${Buffer.from(`
      <svg width="400" height="600" xmlns="http://www.w3.org/2000/svg">
        <rect width="100%" height="100%" fill="#f3f4f6"/>
        <text x="50%" y="40%" text-anchor="middle" font-family="Arial" font-size="18" fill="#374151">
          Virtual Try-On Analysis Complete
        </text>
        <text x="50%" y="60%" text-anchor="middle" font-family="Arial" font-size="14" fill="#6b7280">
          ${description.substring(0, 100)}...
        </text>
      </svg>
    `).toString('base64')}`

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
