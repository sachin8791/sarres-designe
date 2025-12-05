import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL,
    },
  },
});

async function main() {
  try {
    console.log('Fetching system prompts...');
    const prompts = await prisma.systemPrompt.findMany();
    console.log('System prompts:', JSON.stringify(prompts, null, 2));
    
    const activePrompt = await prisma.systemPrompt.findFirst({
      where: { isActive: true },
    });
    console.log('\nActive prompt:', activePrompt ? JSON.stringify(activePrompt, null, 2) : 'No active prompt found');
  } catch (error) {
    console.error('Error fetching prompts:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
