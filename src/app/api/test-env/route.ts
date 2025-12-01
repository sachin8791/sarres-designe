import { NextResponse } from 'next/server'

export async function GET() {
  const envVars = {
    OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY ? 'SET' : 'NOT SET',
    NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET ? 'SET' : 'NOT SET',
    DATABASE_URL: process.env.DATABASE_URL ? 'SET' : 'NOT SET',
    NEXTAUTH_URL: process.env.NEXTAUTH_URL ? 'SET' : 'NOT SET',
  }

  console.log('Environment variables check:', envVars)

  return NextResponse.json({
    message: 'Environment variables check',
    variables: envVars,
    raw: {
      OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY?.substring(0, 10) + '...',
      NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET?.substring(0, 10) + '...',
      DATABASE_URL: process.env.DATABASE_URL,
      NEXTAUTH_URL: process.env.NEXTAUTH_URL,
    }
  })
}
