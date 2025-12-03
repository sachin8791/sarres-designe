import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  // Create admin user
  const adminPassword = await hash('stdoutstdin', 12)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@trav.com' },
    update: {},
    create: {
      email: 'admin@trav.com',
      name: 'Admin User',
      password: adminPassword,
      role: 'ADMIN',
    },
  })

  // Create test user
  const userPassword = await hash('user123', 12)
  const user = await prisma.user.upsert({
    where: { email: 'user@example.com' },
    update: {},
    create: {
      email: 'user@example.com',
      name: 'Test User',
      password: userPassword,
      role: 'USER',
    },
  })

  // Create some sample usage data
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)

  // Add usage records for today
  for (let hour = 9; hour <= 17; hour++) {
    await prisma.usageRecord.upsert({
      where: {
        userId_date_hour: {
          userId: user.id,
          date: today,
          hour,
        },
      },
      update: {},
      create: {
        userId: user.id,
        date: today,
        hour,
        requests: Math.floor(Math.random() * 10) + 1,
      },
    })
  }

  // Add usage records for yesterday
  for (let hour = 9; hour <= 17; hour++) {
    await prisma.usageRecord.upsert({
      where: {
        userId_date_hour: {
          userId: user.id,
          date: yesterday,
          hour,
        },
      },
      update: {},
      create: {
        userId: user.id,
        date: yesterday,
        hour,
        requests: Math.floor(Math.random() * 8) + 1,
      },
    })
  }

  // Create sample preset prompts (associated with admin user)
  await prisma.presetPrompt.upsert({
    where: { 
      userId_name: {
        userId: admin.id,
        name: 'Default Portrait Style'
      }
    },
    update: {},
    create: {
      userId: admin.id,
      name: 'Default Portrait Style',
      prompt: 'Professional portrait photography, high resolution, natural lighting, clean background, focus on face and upper body',
      isActive: true,
    },
  })

  await prisma.presetPrompt.upsert({
    where: { 
      userId_name: {
        userId: admin.id,
        name: 'Bridal Collection Style'
      }
    },
    update: {},
    create: {
      userId: admin.id,
      name: 'Bridal Collection Style',
      prompt: 'Elegant bridal photography, soft romantic lighting, detailed saree textures, traditional jewelry, festive atmosphere',
      isActive: true,
    },
  })

  console.log('Database seeded successfully!')
  console.log('Admin credentials: admin@trav.com / stdoutstdin')
  console.log('User credentials: user@example.com / user123')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
