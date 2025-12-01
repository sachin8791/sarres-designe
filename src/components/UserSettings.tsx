'use client'

import { useState, useEffect } from 'react'
import { BarChart3, Calendar, Clock } from 'lucide-react'

interface UsageStats {
  today: number
  thisWeek: number
  thisMonth: number
  hourlyBreakdown: Record<number, number>
}

interface UserSettingsProps {
  userId: string
}

export function UserSettings({ }: UserSettingsProps) {
  const [stats, setStats] = useState<UsageStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchUsageStats()
  }, [])

  const fetchUsageStats = async () => {
    try {
      const response = await fetch(`/api/user/stats`)
      if (response.ok) {
        const data = await response.json()
        setStats(data)
      }
    } catch (error) {
      console.error('Failed to fetch usage stats:', error)
    } finally {
      setLoading(false)
    }
  }

  const StatCard = ({ title, value, icon: Icon, subtitle }: {
    title: string
    value: string | number
    icon: React.ComponentType<{ className?: string }>
    subtitle?: string
  }) => (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <div className="flex items-center">
        <div className="p-2 bg-blue-100 rounded-lg">
          <Icon className="w-6 h-6 text-blue-600" />
        </div>
        <div className="ml-4">
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          {subtitle && <p className="text-sm text-gray-500">{subtitle}</p>}
        </div>
      </div>
    </div>
  )

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-24 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Usage Analytics */}
      <div>
        <div className="flex items-center space-x-2 mb-6">
          <BarChart3 className="w-5 h-5 text-blue-600" />
          <h2 className="text-xl font-semibold text-gray-900">Usage Analytics</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <StatCard
            title="Today"
            value={stats?.today || 0}
            icon={Calendar}
            subtitle="requests processed"
          />
          <StatCard
            title="This Week"
            value={stats?.thisWeek || 0}
            icon={BarChart3}
            subtitle="total requests"
          />
          <StatCard
            title="This Month"
            value={stats?.thisMonth || 0}
            icon={Clock}
            subtitle="requests this month"
          />
        </div>

        {/* Hourly Breakdown */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Today&apos;s Hourly Activity</h3>
          <div className="grid grid-cols-6 md:grid-cols-12 gap-2">
            {Array.from({ length: 24 }, (_, hour) => (
              <div key={hour} className="text-center">
                <div className="text-xs text-gray-500 mb-1">{hour}:00</div>
                <div className="h-8 bg-gray-100 rounded flex items-end justify-center">
                  <div
                    className="bg-blue-500 rounded-b w-full max-w-6"
                    style={{
                      height: `${Math.min((stats?.hourlyBreakdown?.[hour] || 0) * 20, 32)}px`
                    }}
                  ></div>
                </div>
                <div className="text-xs text-gray-600 mt-1">
                  {stats?.hourlyBreakdown?.[hour] || 0}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Account Settings */}
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Account Settings</h2>
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Change Password
              </label>
              <p className="text-sm text-gray-500 mb-4">
                For security reasons, password changes are not available through the web interface.
                Please contact your administrator if you need to change your password.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Account Status
              </label>
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span className="text-sm text-gray-600">Active</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
