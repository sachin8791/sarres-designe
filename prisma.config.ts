import { defineConfig } from 'prisma/config'

export default defineConfig({
  schema: './prisma/schema.prisma',
  migrations: {
    dir: './prisma/migrations',
  },
  datasource: {
    provider: 'sqlite',
    url: "postgresql://neondb_owner:npg_DcY5IeMFlr7z@ep-patient-sea-ahcvndgu-pooler.c-3.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require",
  },
})
