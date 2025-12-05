'use client'

import { useState, useEffect } from 'react'
import { Users, BarChart3, Settings, Clock, TrendingUp, UserCheck, Plus, X, Edit2, BarChart, ArrowLeft } from 'lucide-react'
import { DEFAULT_SYSTEM_PROMPT } from '@/lib/gemini'
import { Button } from '@/components/ui/Button'
import { BarChart as RechartsBarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell } from 'recharts'
import Link from 'next/link'

interface AdminStats {
  totalUsers: number
  activeUsers: number
  totalRequests: number
  todayRequests: number
  userStats: Array<{
    id: string
    name: string
    shopName?: string
    email: string
    requestsToday: number
    totalRequests: number
    lastActive: string
  }>
  hourlyBreakdown: Record<number, number>
}

export function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'prompts'>('overview')
  const [showCreateUserModal, setShowCreateUserModal] = useState(false)
  const [createUserForm, setCreateUserForm] = useState({
    shopName: '',
    email: '',
    password: '',
    apiKey: '',
    model: 'google/gemini-2.5-flash-image' as 'google/gemini-2.5-flash-image' | 'google/gemini-3-pro-image-preview'
  })
  const [createUserError, setCreateUserError] = useState('')
  const [createUserLoading, setCreateUserLoading] = useState(false)
  
  // Edit user modal state
  const [showEditUserModal, setShowEditUserModal] = useState(false)
  const [editingUser, setEditingUser] = useState<{
    id: string
    shopName: string
    email: string
    apiKey: string
    model: string
  } | null>(null)
  const [editUserForm, setEditUserForm] = useState({
    shopName: '',
    email: '',
    password: '',
    apiKey: '',
    model: 'google/gemini-2.5-flash-image' as 'google/gemini-2.5-flash-image' | 'google/gemini-3-pro-image-preview'
  })
  const [editUserError, setEditUserError] = useState('')
  const [editUserLoading, setEditUserLoading] = useState(false)

  // System prompt state
  const [systemPrompt, setSystemPrompt] = useState(DEFAULT_SYSTEM_PROMPT)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [saveSuccess, setSaveSuccess] = useState(false)

  // Stats modal state
  const [showStatsModal, setShowStatsModal] = useState(false)
  const [statsModalData, setStatsModalData] = useState<{
    user: { id: string; email: string; shopName: string }
    stats: {
      today: number
      thisWeek: number
      thisMonth: number
      allTime: number
      hourlyBreakdown: Record<number, number>
      lastActive: string | null
    }
  } | null>(null)
  const [statsLoading, setStatsLoading] = useState(false)

  useEffect(() => {
    fetchAdminStats()
    fetchSystemPrompt()
  }, [])

  const fetchSystemPrompt = async () => {
    try {
      const response = await fetch('/api/admin/system-prompt')
      if (response.ok) {
        const data = await response.json()
        setSystemPrompt(data.prompt || DEFAULT_SYSTEM_PROMPT)
      } else {
        setSystemPrompt(DEFAULT_SYSTEM_PROMPT)
        setSaveError('Using default prompt. Could not load saved prompt from server.')
      }
    } catch (error) {
      console.error('Failed to fetch system prompt:', error)
      setSaveError('Failed to load system prompt. Using default prompt.')
      setSystemPrompt(DEFAULT_SYSTEM_PROMPT)
    } finally {
      setIsSaving(false)
    }
  }

  const handleSavePrompt = async () => {
    if (!systemPrompt.trim()) return
    
    setIsSaving(true)
    setSaveError('')
    setSaveSuccess(false)
    
    try {
      const response = await fetch('/api/admin/system-prompt', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt: systemPrompt }),
      })
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || 'Failed to save prompt')
      }
      
      setSaveSuccess(true)
      // Hide success message after 3 seconds
      setTimeout(() => setSaveSuccess(false), 3000)
    } catch (error) {
      console.error('Error saving prompt:', error)
      setSaveError(error instanceof Error ? error.message : 'Failed to save prompt. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleResetPrompt = async () => {
    setSystemPrompt(DEFAULT_SYSTEM_PROMPT)
    // Don't save automatically, let the user decide to save
  }

  const fetchAdminStats = async () => {
    try {
      const response = await fetch('/api/admin/stats')
      if (response.ok) {
        const data = await response.json()
        setStats(data)
      }
    } catch (error) {
      console.error('Failed to fetch admin stats:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreateUserError('')
    setCreateUserLoading(true)

    try {
      const response = await fetch('/api/admin/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(createUserForm),
      })

      const data = await response.json()

      if (!response.ok) {
        setCreateUserError(data.error || 'Failed to create user')
        return
      }

      // Reset form and close modal
      setCreateUserForm({ shopName: '', email: '', password: '', apiKey: '', model: 'google/gemini-2.5-flash-image' })
      setShowCreateUserModal(false)
      
      // Refresh stats
      await fetchAdminStats()
    } catch (error) {
      console.error('Failed to create user:', error)
      setCreateUserError('An error occurred. Please try again.')
    } finally {
      setCreateUserLoading(false)
    }
  }

  const handleEditUser = async (userId: string) => {
    try {
      const response = await fetch(`/api/admin/users/${userId}`)
      if (response.ok) {
        const user = await response.json()
        setEditingUser({
          id: user.id,
          shopName: user.shopName || '',
          email: user.email,
          apiKey: user.apiKey || '',
          model: user.model || 'google/gemini-2.5-flash-image'
        })
        setEditUserForm({
          shopName: user.shopName || '',
          email: user.email,
          password: '', // Don't pre-fill password
          apiKey: user.apiKey || '',
          model: (user.model as 'google/gemini-2.5-flash-image' | 'google/gemini-3-pro-image-preview') || 'google/gemini-2.5-flash-image'
        })
        setShowEditUserModal(true)
        setEditUserError('')
      }
    } catch (error) {
      console.error('Failed to fetch user:', error)
    }
  }

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingUser) return

    setEditUserError('')
    setEditUserLoading(true)

    try {
      const response = await fetch(`/api/admin/users/${editingUser.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(editUserForm),
      })

      const data = await response.json()

      if (!response.ok) {
        setEditUserError(data.error || 'Failed to update user')
        return
      }

      // Close modal and refresh
      setShowEditUserModal(false)
      setEditingUser(null)
      await fetchAdminStats()
    } catch (error) {
      console.error('Failed to update user:', error)
      setEditUserError('An error occurred. Please try again.')
    } finally {
      setEditUserLoading(false)
    }
  }

  const handleViewStats = async (userId: string) => {
    setStatsLoading(true)
    setShowStatsModal(true)
    
    try {
      const response = await fetch(`/api/admin/users/${userId}/stats`)
      if (response.ok) {
        const data = await response.json()
        setStatsModalData(data)
      } else {
        setStatsModalData(null)
      }
    } catch (error) {
      console.error('Failed to fetch user stats:', error)
      setStatsModalData(null)
    } finally {
      setStatsLoading(false)
    }
  }

  const StatCard = ({ title, value, icon: Icon, subtitle, trend }: {
    title: string
    value: string | number
    icon: React.ComponentType<{ className?: string }>
    subtitle?: string
    trend?: string
  }) => (
    <div className="bg-white rounded-lg border border-gray-200 p-4 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center min-w-0 flex-1">
          <div className="p-2 bg-blue-100 rounded-lg shrink-0">
            <Icon className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600" />
          </div>
          <div className="ml-3 sm:ml-4 min-w-0 flex-1">
            <p className="text-xs sm:text-sm font-medium text-gray-600 truncate">{title}</p>
            <p className="text-xl sm:text-2xl font-bold text-gray-900">{value}</p>
            {subtitle && <p className="text-xs sm:text-sm text-gray-500 truncate">{subtitle}</p>}
          </div>
        </div>
        {trend && (
          <div className="flex items-center text-green-600 shrink-0 ml-2">
            <TrendingUp className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
            <span className="text-xs sm:text-sm font-medium">{trend}</span>
          </div>
        )}
      </div>
    </div>
  )

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 bg-gray-200 rounded"></div>
            ))}
          </div>
          <div className="h-64 bg-gray-200 rounded"></div>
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

      {/* Navigation Tabs */}
      <div className="bg-white rounded-lg border border-gray-200">
        <nav className="flex space-x-8 px-6">
          {[
            { id: 'overview', label: 'Overview', icon: BarChart3 },
            { id: 'users', label: 'Users', icon: Users },
            { id: 'prompts', label: 'Prompts', icon: Settings },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            <StatCard
              title="Total Users"
              value={stats?.totalUsers || 0}
              icon={Users}
              trend="+12%"
            />
            <StatCard
              title="Active Today"
              value={stats?.activeUsers || 0}
              icon={UserCheck}
              subtitle="users processed requests"
            />
            <StatCard
              title="Today's Requests"
              value={stats?.todayRequests || 0}
              icon={Clock}
              trend="+8%"
            />
            <StatCard
              title="Total Requests"
              value={stats?.totalRequests || 0}
              icon={BarChart3}
              subtitle="all time"
            />
          </div>

          {/* Hourly Activity Chart */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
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

          {/* User Requests Distribution Chart */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">User Requests Distribution</h3>
            <ResponsiveContainer width="100%" height={300}>
              <RechartsBarChart
                data={stats?.userStats.slice(0, 10).map(user => ({
                  name: (user.shopName || user.name || 'Unknown').substring(0, 15),
                  today: user.requestsToday,
                  total: user.totalRequests
                })) || []}
                margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="name" 
                  angle={-45}
                  textAnchor="end"
                  height={80}
                  tick={{ fontSize: 12 }}
                />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip 
                  formatter={(value: number) => [`${value} requests`, '']}
                  labelStyle={{ color: '#374151' }}
                />
                <Legend />
                <Bar dataKey="today" fill="#10b981" name="Today" />
                <Bar dataKey="total" fill="#6366f1" name="Total" />
              </RechartsBarChart>
            </ResponsiveContainer>
          </div>

          {/* Top Users */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Top Users Today</h3>
            <div className="space-y-3">
              {stats?.userStats.slice(0, 5).map((user) => (
                <div key={user.id} className="flex items-center justify-between py-2">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="text-sm font-medium text-blue-600">
                        {user.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{user.name}</p>
                      <p className="text-sm text-gray-500">{user.email}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-gray-900">{user.requestsToday}</p>
                    <p className="text-sm text-gray-500">requests today</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Users Tab */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-lg border border-gray-200">
          <div className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-medium text-gray-900">User Management</h3>
              <Button onClick={() => setShowCreateUserModal(true)} className="flex items-center space-x-2">
                <Plus className="w-4 h-4" />
                <span>Add New User</span>
              </Button>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Shop Name / User
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Today&apos;s Requests
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Total Requests
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Last Active
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {stats?.userStats.map((user) => (
                    <tr key={user.id}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                            <span className="text-sm font-medium text-blue-600">
                              {user.name.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">{user.shopName || user.name}</div>
                            <div className="text-sm text-gray-500">{user.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {user.requestsToday}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {user.totalRequests}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {user.lastActive}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          Active
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex items-center space-x-2">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleViewStats(user.id)}
                            className="flex items-center space-x-1"
                          >
                            <BarChart className="w-4 h-4" />
                            <span>Stats</span>
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleEditUser(user.id)}
                            className="flex items-center space-x-1"
                          >
                            <Edit2 className="w-4 h-4" />
                            <span>Edit</span>
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Prompts Tab */}
      {activeTab === 'prompts' && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="mb-6">
            <h3 className="text-lg font-medium text-gray-900 mb-2">System Prompt Management</h3>
            <p className="text-sm text-gray-600">
              Edit the system prompt that will be used for all image generations
            </p>
          </div>

          <div className="space-y-6">
            <div className="border border-gray-200 rounded-lg p-6 bg-gray-50">
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-medium text-gray-900">System Prompt</h4>
              </div>
              
              <div className="space-y-4">
                <div className="relative">
                  <textarea
                    id="system-prompt"
                    rows={12}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
                    placeholder="Enter system prompt here..."
                    value={systemPrompt}
                    onChange={(e) => setSystemPrompt(e.target.value)}
                  />
                </div>
                
                <div className="flex justify-end space-x-3 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleResetPrompt}
                    disabled={isSaving}
                    className="px-4 py-2"
                  >
                    Reset to Default
                  </Button>
                  <Button
                    type="button"
                    onClick={handleSavePrompt}
                    disabled={isSaving || !systemPrompt.trim()}
                  >
                    {isSaving ? 'Saving...' : 'Save Prompt'}
                  </Button>
                </div>
              </div>
              
              {saveError && (
                <div className="mt-4 p-3 bg-red-50 text-red-700 text-sm rounded-md">
                  {saveError}
                </div>
              )}
              
              {saveSuccess && (
                <div className="mt-4 p-3 bg-green-50 text-green-700 text-sm rounded-md">
                  Prompt saved successfully!
                </div>
              )}
            </div>
            
            <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4">
              <div className="flex">
                <div className="shrink-0">
                  <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <p className="text-sm text-yellow-700">
                    This prompt will be used as the system instruction for all image generations. 
                    Be careful when making changes as it affects all users.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create User Modal */}
      {showCreateUserModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Create New User</h3>
              <button
                onClick={() => {
                  setShowCreateUserModal(false)
                  setCreateUserForm({ shopName: '', email: '', password: '', apiKey: '', model: 'google/gemini-2.5-flash-image' })
                  setCreateUserError('')
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-4">
              <div>
                <label htmlFor="shopName" className="block text-sm font-medium text-gray-700 mb-1">
                  Shop Name
                </label>
                <input
                  id="shopName"
                  type="text"
                  required
                  value={createUserForm.shopName}
                  onChange={(e) => setCreateUserForm({ ...createUserForm, shopName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter shop name"
                />
              </div>

              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={createUserForm.email}
                  onChange={(e) => setCreateUserForm({ ...createUserForm, email: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter email address"
                />
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  required
                  value={createUserForm.password}
                  onChange={(e) => setCreateUserForm({ ...createUserForm, password: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter password"
                />
              </div>

              <div>
                <label htmlFor="apiKey" className="block text-sm font-medium text-gray-700 mb-1">
                  API Key
                </label>
                <input
                  id="apiKey"
                  type="text"
                  required
                  value={createUserForm.apiKey}
                  onChange={(e) => setCreateUserForm({ ...createUserForm, apiKey: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter API key"
                />
              </div>

              <div>
                <label htmlFor="model" className="block text-sm font-medium text-gray-700 mb-1">
                  Model
                </label>
                <select
                  id="model"
                  required
                  value={createUserForm.model}
                  onChange={(e) => setCreateUserForm({ ...createUserForm, model: e.target.value as 'google/gemini-2.5-flash-image' | 'google/gemini-3-pro-image-preview' })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="google/gemini-2.5-flash-image">Google: Gemini 2.5 Flash Image (Nano Banana)</option>
                  <option value="google/gemini-3-pro-image-preview">Google: Nano Banana Pro (Gemini 3 Pro Image Preview)</option>
                </select>
              </div>

              {createUserError && (
                <div className="text-red-600 text-sm">{createUserError}</div>
              )}

              <div className="flex space-x-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowCreateUserModal(false)
                    setCreateUserForm({ shopName: '', email: '', password: '', apiKey: '', model: 'google/gemini-2.5-flash-image' })
                    setCreateUserError('')
                  }}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createUserLoading}
                  className="flex-1"
                >
                  {createUserLoading ? 'Creating...' : 'Create User'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {showEditUserModal && editingUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Edit User</h3>
              <button
                onClick={() => {
                  setShowEditUserModal(false)
                  setEditingUser(null)
                  setEditUserForm({ shopName: '', email: '', password: '', apiKey: '', model: 'google/gemini-2.5-flash-image' })
                  setEditUserError('')
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateUser} className="space-y-4">
              <div>
                <label htmlFor="editShopName" className="block text-sm font-medium text-gray-700 mb-1">
                  Shop Name
                </label>
                <input
                  id="editShopName"
                  type="text"
                  required
                  value={editUserForm.shopName}
                  onChange={(e) => setEditUserForm({ ...editUserForm, shopName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter shop name"
                />
              </div>

              <div>
                <label htmlFor="editEmail" className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <input
                  id="editEmail"
                  type="email"
                  required
                  value={editUserForm.email}
                  onChange={(e) => setEditUserForm({ ...editUserForm, email: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter email address"
                />
              </div>

              <div>
                <label htmlFor="editPassword" className="block text-sm font-medium text-gray-700 mb-1">
                  Password (leave blank to keep current)
                </label>
                <input
                  id="editPassword"
                  type="password"
                  value={editUserForm.password}
                  onChange={(e) => setEditUserForm({ ...editUserForm, password: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter new password (optional)"
                />
              </div>

              <div>
                <label htmlFor="editApiKey" className="block text-sm font-medium text-gray-700 mb-1">
                  API Key
                </label>
                <input
                  id="editApiKey"
                  type="text"
                  required
                  value={editUserForm.apiKey}
                  onChange={(e) => setEditUserForm({ ...editUserForm, apiKey: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter API key"
                />
              </div>

              <div>
                <label htmlFor="editModel" className="block text-sm font-medium text-gray-700 mb-1">
                  Model
                </label>
                <select
                  id="editModel"
                  required
                  value={editUserForm.model}
                  onChange={(e) => setEditUserForm({ ...editUserForm, model: e.target.value as 'google/gemini-2.5-flash-image' | 'google/gemini-3-pro-image-preview' })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="google/gemini-2.5-flash-image">Google: Gemini 2.5 Flash Image (Nano Banana)</option>
                  <option value="google/gemini-3-pro-image-preview">Google: Nano Banana Pro (Gemini 3 Pro Image Preview)</option>
                </select>
              </div>

              {editUserError && (
                <div className="text-red-600 text-sm">{editUserError}</div>
              )}

              <div className="flex space-x-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowEditUserModal(false)
                    setEditingUser(null)
                    setEditUserForm({ shopName: '', email: '', password: '', apiKey: '', model: 'google/gemini-2.5-flash-image' })
                    setEditUserError('')
                  }}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={editUserLoading}
                  className="flex-1"
                >
                  {editUserLoading ? 'Updating...' : 'Update User'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stats Modal */}
      {showStatsModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                User Statistics
                {statsModalData && (
                  <span className="text-sm font-normal text-gray-600 ml-2">
                    - {statsModalData.user.shopName || statsModalData.user.email}
                  </span>
                )}
              </h3>
              <button
                onClick={() => {
                  setShowStatsModal(false)
                  setStatsModalData(null)
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {statsLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : statsModalData ? (
              <div className="space-y-6">
                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="bg-blue-50 rounded-lg border border-blue-200 p-4">
                    <p className="text-sm font-medium text-blue-600">Today</p>
                    <p className="text-2xl font-bold text-blue-900">{statsModalData.stats.today}</p>
                    <p className="text-xs text-blue-600 mt-1">requests</p>
                  </div>
                  <div className="bg-green-50 rounded-lg border border-green-200 p-4">
                    <p className="text-sm font-medium text-green-600">This Week</p>
                    <p className="text-2xl font-bold text-green-900">{statsModalData.stats.thisWeek}</p>
                    <p className="text-xs text-green-600 mt-1">requests</p>
                  </div>
                  <div className="bg-purple-50 rounded-lg border border-purple-200 p-4">
                    <p className="text-sm font-medium text-purple-600">This Month</p>
                    <p className="text-2xl font-bold text-purple-900">{statsModalData.stats.thisMonth}</p>
                    <p className="text-xs text-purple-600 mt-1">requests</p>
                  </div>
                  <div className="bg-orange-50 rounded-lg border border-orange-200 p-4">
                    <p className="text-sm font-medium text-orange-600">All Time</p>
                    <p className="text-2xl font-bold text-orange-900">{statsModalData.stats.allTime}</p>
                    <p className="text-xs text-orange-600 mt-1">requests</p>
                  </div>
                </div>

                {/* Hourly Activity Chart */}
                <div className="bg-white rounded-lg border border-gray-200 p-6">
                  <h4 className="text-lg font-medium text-gray-900 mb-4">Today&apos;s Hourly Activity</h4>
                  <ResponsiveContainer width="100%" height={300}>
                    <AreaChart
                      data={Object.entries(statsModalData.stats.hourlyBreakdown).map(([hour, count]) => ({
                        hour: `${hour}:00`,
                        requests: count
                      }))}
                      margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="colorUserRequests" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.8}/>
                          <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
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
                        labelStyle={{ color: '#374151', fontSize: 12 }}
                      />
                      <Legend />
                      <Area 
                        type="monotone" 
                        dataKey="requests" 
                        stroke="#8b5cf6" 
                        fillOpacity={1} 
                        fill="url(#colorUserRequests)"
                        name="Requests"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                {/* Requests Distribution Pie Chart */}
                <div className="bg-white rounded-lg border border-gray-200 p-6">
                  <h4 className="text-lg font-medium text-gray-900 mb-4">Requests Distribution</h4>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={[
                          { name: 'Today', value: statsModalData.stats.today },
                          { name: 'This Week', value: statsModalData.stats.thisWeek - statsModalData.stats.today },
                          { name: 'This Month', value: statsModalData.stats.thisMonth - statsModalData.stats.thisWeek },
                          { name: 'Earlier', value: statsModalData.stats.allTime - statsModalData.stats.thisMonth }
                        ].filter(item => item.value > 0)}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name}: ${(percent || 0 * 100).toFixed(0)}%`}
                        outerRadius={100}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {[
                          { name: 'Today', value: statsModalData.stats.today },
                          { name: 'This Week', value: statsModalData.stats.thisWeek - statsModalData.stats.today },
                          { name: 'This Month', value: statsModalData.stats.thisMonth - statsModalData.stats.thisWeek },
                          { name: 'Earlier', value: statsModalData.stats.allTime - statsModalData.stats.thisMonth }
                        ].filter(item => item.value > 0).map((entry, index) => {
                          const COLORS = ['#10b981', '#3b82f6', '#8b5cf6', '#f59e0b'];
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

                {/* Last Active */}
                {statsModalData.stats.lastActive && (
                  <div className="bg-gray-50 rounded-lg border border-gray-200 p-4">
                    <p className="text-sm text-gray-600">
                      <span className="font-medium">Last Active:</span>{' '}
                      {new Date(statsModalData.stats.lastActive).toLocaleString()}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500">
                Failed to load statistics
              </div>
            )}

            <div className="mt-6 flex justify-end">
              <Button
                variant="outline"
                onClick={() => {
                  setShowStatsModal(false)
                  setStatsModalData(null)
                }}
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
