'use client'

import { useState, useEffect } from 'react'
import { BarChart3, Calendar, Clock, ArrowLeft } from 'lucide-react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import Link from 'next/link'
import { Button } from '@/components/ui/Button'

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
      {/* Back Button */}
      <Link href="/">
        <Button
          variant="outline"
          className="flex items-center space-x-2 text-gray-700 hover:text-gray-900 border-gray-300"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Generation</span>
        </Button>
      </Link>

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

        {/* Hourly Activity Chart */}
        <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Today&apos;s Hourly Activity</h3>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart
              data={Array.from({ length: 24 }, (_, hour) => ({
                hour: `${hour}:00`,
                requests: stats?.hourlyBreakdown?.[hour] || 0
              }))}
              margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id="colorRequests" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="hour" 
                tick={{ fontSize: 12 }}
                interval={1}
              />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip 
                formatter={(value: number) => [`${value} requests`, 'Requests']}
                labelStyle={{ color: '#374151' }}
              />
              <Legend />
              <Area 
                type="monotone" 
                dataKey="requests" 
                stroke="#3b82f6" 
                fillOpacity={1} 
                fill="url(#colorRequests)"
                name="Requests"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Requests Distribution Chart */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Requests Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={[
                  { name: 'Today', value: stats?.today || 0 },
                  { name: 'This Week', value: (stats?.thisWeek || 0) - (stats?.today || 0) },
                  { name: 'This Month', value: (stats?.thisMonth || 0) - (stats?.thisWeek || 0) }
                ].filter(item => item.value > 0)}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${( percent || 0 * 100).toFixed(0)}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {[
                  { name: 'Today', value: stats?.today || 0 },
                  { name: 'This Week', value: (stats?.thisWeek || 0) - (stats?.today || 0) },
                  { name: 'This Month', value: (stats?.thisMonth || 0) - (stats?.thisWeek || 0) }
                ].filter(item => item.value > 0).map((entry, index) => {
                  const COLORS = ['#10b981', '#3b82f6', '#8b5cf6'];
                  return <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />;
                })}
              </Pie>
              <Tooltip 
                formatter={(value: number) => `${value} requests`}
              />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      
    </div>
  )
}
