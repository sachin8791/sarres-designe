import { defineConfig } from 'prisma/config'

export default defineConfig({
  schema: './prisma/schema.prisma',
  migrations: {
    dir: './prisma/migrations',
  },
  datasource: {
    provider: 'sqlite',
    url: 'file:./dev.db',
  },
})
