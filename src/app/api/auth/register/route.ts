import { NextRequest, NextResponse } from 'next/server'

// Public registration is disabled. Users must be created by admin through the admin panel.
export async function POST(request: NextRequest) {
  return NextResponse.json(
    { error: 'Public registration is disabled. Please contact your administrator to create an account.' },
    { status: 403 }
  )
}
