'use client'

import { useSession, signOut } from 'next-auth/react'
import { User, LogOut, Settings, Menu } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/badge'
import { useState } from 'react'

export function Header() {
  const { data: session } = useSession()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const handleSignOut = () => {
    signOut({ callbackUrl: '/auth/signin' })
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/95 border-gray-200">
      <div className="container mx-auto px-3 sm:px-4 lg:px-6">
        <div className="flex h-14 sm:h-16 items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-4">
            <h1 className="text-base sm:text-lg lg:text-xl font-semibold text-gray-900 truncate">
              Virtual Saree Try-On
            </h1>
          </div>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center gap-2 lg:gap-4">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <User className="w-4 h-4 shrink-0" />
              <span className="truncate max-w-[150px] lg:max-w-none">
                {session?.user?.name || session?.user?.email}
              </span>
              {session?.user?.role === 'ADMIN' && (
                <Badge variant="destructive" className="text-xs bg-red-100 text-red-800 border-red-200">
                  Admin
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-1 lg:gap-2">
              {session?.user?.role === 'ADMIN' && (
                <Link href="/admin">
                  <Button variant="outline" size="sm" className="text-xs lg:text-sm border-gray-300 text-gray-700 hover:bg-gray-50">
                    Admin
                  </Button>
                </Link>
              )}

              <Link href="/settings">
                <Button variant="ghost" size="sm" className="hidden lg:flex items-center gap-1 text-gray-700 hover:text-gray-900 hover:bg-gray-100">
                  <Settings className="w-4 h-4" />
                  <span>Settings</span>
                </Button>
                <Button variant="ghost" size="sm" className="lg:hidden text-gray-700 hover:text-gray-900 hover:bg-gray-100" title="Settings">
                  <Settings className="w-4 h-4" />
                </Button>
              </Link>

              <Button
                onClick={handleSignOut}
                variant="ghost"
                size="sm"
                className="hidden lg:flex items-center gap-1 text-red-600 hover:text-red-700 hover:bg-red-50"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </Button>
              <Button
                onClick={handleSignOut}
                variant="ghost"
                size="sm"
                className="lg:hidden text-red-600 hover:text-red-700 hover:bg-red-50"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs text-gray-600">
              <User className="w-3.5 h-3.5" />
              {session?.user?.role === 'ADMIN' && (
                <Badge variant="destructive" className="text-[10px] px-1 py-0 bg-red-100 text-red-800 border-red-200">
                  Admin
                </Badge>
              )}
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-gray-700 hover:text-gray-900 hover:bg-gray-100"
            >
              <Menu className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {/* Mobile Menu Dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t bg-white pb-3 pt-3 space-y-2 border-gray-200">
            <div className="px-2 text-sm text-gray-600 truncate">
              {session?.user?.name || session?.user?.email}
            </div>
            <div className="flex flex-col gap-1 px-2">
              {session?.user?.role === 'ADMIN' && (
                <Link href="/admin" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="outline" size="sm" className="w-full justify-start text-sm border-gray-300 text-gray-700 hover:bg-gray-50">
                    Admin Dashboard
                  </Button>
                </Link>
              )}
              <Link href="/settings" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="ghost" size="sm" className="w-full justify-start text-sm text-gray-700 hover:text-gray-900 hover:bg-gray-100">
                  <Settings className="w-4 h-4 mr-2" />
                  Settings
                </Button>
              </Link>
              <Button
                onClick={() => {
                  handleSignOut()
                  setMobileMenuOpen(false)
                }}
                variant="ghost"
                size="sm"
                className="w-full justify-start text-sm text-red-600 hover:text-red-700 hover:bg-red-50"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sign Out
              </Button>
            </div>
          </div>
        )}
      </div>
    </header>
  )
}
