'use client'

import { useState, useEffect } from 'react'
import { Users, BarChart3, Settings, Clock, TrendingUp, UserCheck, Plus, X, Edit2, BarChart } from 'lucide-react'
import { Button } from '@/components/ui/Button'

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
    apiKey: ''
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
  } | null>(null)
  const [editUserForm, setEditUserForm] = useState({
    shopName: '',
    email: '',
    password: '',
    apiKey: ''
  })
  const [editUserError, setEditUserError] = useState('')
  const [editUserLoading, setEditUserLoading] = useState(false)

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
  }, [])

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
      setCreateUserForm({ shopName: '', email: '', password: '', apiKey: '' })
      setShowCreateUserModal(false)
      
      // Refresh stats
      await fetchAdminStats()
    } catch (error) {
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
          apiKey: user.apiKey || ''
        })
        setEditUserForm({
          shopName: user.shopName || '',
          email: user.email,
          password: '', // Don't pre-fill password
          apiKey: user.apiKey || ''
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
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <div className="flex items-center justify-between">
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
        {trend && (
          <div className="flex items-center text-green-600">
            <TrendingUp className="w-4 h-4 mr-1" />
            <span className="text-sm font-medium">{trend}</span>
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
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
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
            <div className="grid grid-cols-6 md:grid-cols-12 gap-2">
              {Array.from({ length: 24 }, (_, hour) => (
                <div key={hour} className="text-center">
                  <div className="text-xs text-gray-500 mb-1">{hour}:00</div>
                  <div className="h-12 bg-gray-100 rounded flex items-end justify-center">
                    <div
                      className="bg-blue-500 rounded-b w-full max-w-6"
                      style={{
                        height: `${Math.min((stats?.hourlyBreakdown?.[hour] || 0) * 3, 48)}px`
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
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-medium text-gray-900">Preset Prompts Management</h3>
            <Button>Add Preset Prompt</Button>
          </div>

          <div className="space-y-4">
            <div className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-gray-900">Default Portrait Style</h4>
                  <p className="text-sm text-gray-600 mt-1">
                    Applied to all users unless overridden by user-specific prompts
                  </p>
                </div>
                <Button variant="outline" size="sm">Edit</Button>
              </div>
            </div>

            <div className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-gray-900">Bridal Collection Style</h4>
                  <p className="text-sm text-gray-600 mt-1">
                    Specialized prompt for bridal saree try-ons
                  </p>
                </div>
                <Button variant="outline" size="sm">Edit</Button>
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
                  setCreateUserForm({ shopName: '', email: '', password: '', apiKey: '' })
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

              {createUserError && (
                <div className="text-red-600 text-sm">{createUserError}</div>
              )}

              <div className="flex space-x-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowCreateUserModal(false)
                    setCreateUserForm({ shopName: '', email: '', password: '', apiKey: '' })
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
                  setEditUserForm({ shopName: '', email: '', password: '', apiKey: '' })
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
                    setEditUserForm({ shopName: '', email: '', password: '', apiKey: '' })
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

                {/* Hourly Breakdown */}
                <div className="bg-white rounded-lg border border-gray-200 p-6">
                  <h4 className="text-lg font-medium text-gray-900 mb-4">Today&apos;s Hourly Activity</h4>
                  <div className="grid grid-cols-6 md:grid-cols-12 gap-2">
                    {Array.from({ length: 24 }, (_, hour) => (
                      <div key={hour} className="text-center">
                        <div className="text-xs text-gray-500 mb-1">{hour}:00</div>
                        <div className="h-12 bg-gray-100 rounded flex items-end justify-center">
                          <div
                            className="bg-blue-500 rounded-b w-full max-w-6"
                            style={{
                              height: `${Math.min((statsModalData.stats.hourlyBreakdown[hour] || 0) * 20, 48)}px`
                            }}
                          ></div>
                        </div>
                        <div className="text-xs text-gray-600 mt-1">
                          {statsModalData.stats.hourlyBreakdown[hour] || 0}
                        </div>
                      </div>
                    ))}
                  </div>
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
