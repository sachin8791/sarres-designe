'use client'

import { useSession, signOut } from 'next-auth/react'
import { User, LogOut, Settings } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/Button'

export function Header() {
  const { data: session } = useSession()

  const handleSignOut = () => {
    signOut({ callbackUrl: '/auth/signin' })
  }

  return (
    <header className="bg-white border-b border-gray-200 px-4 py-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <h1 className="text-xl font-semibold text-gray-900">
            Virtual Saree Try-On
          </h1>
        </div>

        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2 text-sm text-gray-600">
            <User className="w-4 h-4" />
            <span>{session?.user?.name || session?.user?.email}</span>
            {session?.user?.role === 'ADMIN' && (
              <span className="bg-red-100 text-red-800 text-xs px-2 py-0.5 rounded-full">
                Admin
              </span>
            )}
          </div>

          <div className="flex items-center space-x-2">
            {session?.user?.role === 'ADMIN' && (
              <Link href="/admin">
                <Button variant="outline" size="sm">
                  Admin Dashboard
                </Button>
              </Link>
            )}

            <Link href="/settings">
              <Button variant="ghost" size="sm" className="flex items-center space-x-1">
                <Settings className="w-4 h-4" />
                <span>Settings</span>
              </Button>
            </Link>

            <Button
              onClick={handleSignOut}
              variant="ghost"
              size="sm"
              className="flex items-center space-x-1 text-red-600 hover:text-red-700 hover:bg-red-50"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </Button>
          </div>
        </div>
      </div>
    </header>
  )
}
