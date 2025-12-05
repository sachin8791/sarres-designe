import { prisma } from './prisma'
import { DEFAULT_SYSTEM_PROMPT } from './gemini'

export async function getActiveSystemPrompt() {
  try {
    const activePrompt = await prisma.systemPrompt.findFirst({
      where: { isActive: true },
      orderBy: { updatedAt: 'desc' },
    })
    return activePrompt?.prompt || DEFAULT_SYSTEM_PROMPT
  } catch (error) {
    console.error('Failed to fetch system prompt:', error)
    return DEFAULT_SYSTEM_PROMPT
  }
}
