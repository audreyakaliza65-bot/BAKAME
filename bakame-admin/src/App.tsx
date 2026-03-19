import { useState, useEffect } from 'react'
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts'
import { Users, Phone, MessageSquare, Download, Activity, LayoutDashboard, Database, Shield, LogOut, Search, Clock, Zap, FileText } from 'lucide-react'
import './App.css'

interface UsageStats {
  total_sessions: number
  unique_users: number
  recent_sessions_24h: number
  module_statistics: Record<string, {
    total_usage: number
    unique_users: number
    total_duration: number
  }>
  last_updated: string
}

interface UserSession {
  id: number
  phone_number: string
  session_id: string
  module_name: string
  interaction_type: string
  user_input: string
  ai_response: string
  timestamp: string
}

interface CurriculumStandard {
  subject: string
  grade_level: string
  standards: string[]
  bakame_approach: string
}

const COLORS = ['#6366f1', '#a855f7', '#ec4899', '#f43f5e', '#8b5cf6']

function App() {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [stats, setStats] = useState<UsageStats | null>(null)
  const [sessions, setSessions] = useState<UserSession[]>([])
  const [curriculum, setCurriculum] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [loginForm, setLoginForm] = useState({ username: '', password: '' })
  const [isVerifying, setIsVerifying] = useState(true)
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null)
  const [lockedOut, setLockedOut] = useState(false)
  const [lockoutSeconds, setLockoutSeconds] = useState(0)

  const API_BASE = 'http://localhost:8000'

  const handleLogin = async () => {
    try {
      const response = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginForm.username, password: loginForm.password })
      })
      if (response.ok) {
        const data = await response.json()
        localStorage.setItem('bakame_admin_token', data.access_token)
        localStorage.setItem('bakame_admin_logged_in', 'true')
        setIsLoggedIn(true)
      } else {
        alert('Access Denied: Invalid credentials')
      }
    } catch (error) {
      console.error('Login error:', error)
      alert('Connection failed')
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('bakame_admin_token')
    localStorage.removeItem('bakame_admin_logged_in')
    setIsLoggedIn(false)
  }

  useEffect(() => {
    const verifyToken = async () => {
      const token = localStorage.getItem('bakame_admin_token')
      if (!token) {
        setIsVerifying(false)
        return
      }
      try {
        const response = await fetch(`${API_BASE}/auth/me`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
        if (response.ok) {
          setIsLoggedIn(true)
        } else {
          handleLogout()
        }
      } catch (error) {
        handleLogout()
      } finally {
        setIsVerifying(false)
      }
    }
    verifyToken()
  }, [])

  useEffect(() => {
    const checkLockout = async () => {
      try {
        const response = await fetch(`${API_BASE}/auth/lockout-status`)
        if (response.ok) {
          const data = await response.json()
          if (data.locked_out) {
            setLockedOut(true)
            setLockoutSeconds(data.retry_after_seconds || 900)
          }
        }
      } catch (e) {
        // If check fails, allow login attempt
      }
    }
    if (!isLoggedIn && !isVerifying) {
      checkLockout()
    }
  }, [isLoggedIn, isVerifying])

  useEffect(() => {
    if (isLoggedIn) {
      fetchStats()
      fetchSessions()
      fetchCurriculum()
    }
  }, [isLoggedIn])

  const getHeaders = () => {
    const token = localStorage.getItem('bakame_admin_token')
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  }

  const fetchStats = async () => {
    try {
      const response = await fetch(`${API_BASE}/admin/stats`, { headers: getHeaders() })
      if (response.ok) {
        const data = await response.json()
        setStats(data)
      } else {
        console.warn('Backend returned stats error or is empty. Throwing empty state.')
        setStats(null)
      }
    } catch (error) {
      console.error('Error fetching stats:', error)
      setStats(null)
    }
  }

  const fetchSessions = async () => {
    try {
      const response = await fetch(`${API_BASE}/admin/sessions?limit=50`, { headers: getHeaders() })
      if (response.ok) {
        const data = await response.json()
        setSessions(data)
      } else {
        console.warn('Backend returned session error or is empty.')
        setSessions([])
      }
    } catch (error) {
      console.error('Error fetching sessions:', error)
      setSessions([])
    }
  }

  const fetchCurriculum = async () => {
    try {
      const response = await fetch(`${API_BASE}/admin/curriculum`, { headers: getHeaders() })
      if (response.ok) {
        const data = await response.json()
        setCurriculum(data)
      } else {
        console.warn('Backend returned DB curriculum error or is empty.')
        setCurriculum(null)
      }
    } catch (error) {
      console.error('Error fetching curriculum:', error)
      setCurriculum(null)
    }
  }

  const handleExportCSV = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('bakame_admin_token')
      const response = await fetch(`${API_BASE}/admin/export/csv`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = 'bakame_user_sessions.csv'
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
      }
    } catch (error) {
      console.error('Error exporting CSV:', error)
    } finally {
      setLoading(false)
    }
  }

  if (isVerifying) {
    return <div className="min-h-screen bg-slate-950 flex items-center justify-center relative overflow-hidden font-sans">
      <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
    </div>
  }

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center relative overflow-hidden font-sans">
        {/* Animated Background Gradients */}
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-indigo-600/20 blur-[120px] animate-pulse"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-fuchsia-600/20 blur-[120px] animate-pulse delay-1000"></div>
        
        <div className="relative z-10 w-full max-w-md p-8 bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl">
          <div className="text-center mb-10">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg shadow-indigo-500/30 mb-6">
              <Shield className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-3xl font-bold text-white tracking-tight">System Control</h2>
            <p className="mt-2 text-sm text-slate-400 font-medium">{lockedOut ? 'Security Lockdown Active' : 'Authenticate to access BAKAME Core'}</p>
          </div>
          
          {lockedOut ? (
            <div className="text-center py-6 bg-rose-500/10 rounded-2xl border border-rose-500/20">
              <div className="text-rose-400 text-lg font-bold mb-2">Access Denied</div>
              <p className="text-slate-400 text-sm px-4">Too many failed login attempts from your location.</p>
              <p className="text-slate-500 text-xs mt-4 p-3 bg-slate-950/50 rounded-xl border border-white/5 mx-6">
                Security protocols active.<br/>Try again in {Math.ceil(lockoutSeconds / 60)} minutes.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <input
                  id="username-input"
                  type="text"
                  required
                  className="w-full px-4 py-3 bg-slate-900/50 border border-slate-700/50 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                  placeholder="Operator ID"
                  value={loginForm.username}
                  onChange={(e) => setLoginForm({...loginForm, username: e.target.value})}
                />
              </div>
              <div>
                <input
                  id="password-input"
                  type="password"
                  required
                  className="w-full px-4 py-3 bg-slate-900/50 border border-slate-700/50 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                  placeholder="Access Code"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({...loginForm, password: e.target.value})}
                />
              </div>
              
              <button
                id="login-button"
                type="button"
                onClick={handleLogin}
                className="w-full py-3.5 px-4 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold rounded-xl shadow-lg shadow-indigo-500/25 transition-all duration-200 flex items-center justify-center space-x-2"
              >
                <span>Initialize Override</span>
                <Activity className="w-4 h-4 ml-2" />
              </button>
            </div>
          )}
        </div>
      </div>
    )
  }

  const moduleUsageData = stats && stats.module_statistics ? Object.entries(stats.module_statistics).map(([name, data]) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1),
    Usage: data.total_usage
  })) : []

  const interactionTypeData = sessions.length > 0
    ? Object.entries(
        sessions.reduce((acc, s) => {
          const type = s.interaction_type.toLowerCase() === 'voice' ? 'Direct Voice' : 'SMS Command';
          acc[type] = (acc[type] || 0) + 1;
          return acc;
        }, {} as Record<string, number>)
      ).map(([name, value]) => ({ name, value }))
    : [];

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const areaData = sessions.length > 0
    ? dayNames.map(day => ({
        name: day,
        sessions: sessions.filter(s => {
          const d = new Date(s.timestamp);
          return dayNames[d.getDay()] === day;
        }).length
      }))
    : dayNames.map(day => ({ name: day, sessions: 0 }));

  const uniqueStudents = [...new Set(sessions.map(s => s.phone_number))];
  const displayedSessions = selectedStudent 
    ? sessions.filter(s => s.phone_number === selectedStudent)
    : sessions;

  return (
    <div className="flex h-screen overflow-hidden bg-slate-950 text-slate-200 font-sans">
      
      {/* Dynamic Background Elements */}
      <div className="fixed inset-0 z-0 pointer-events-none">
         <div className="absolute top-[20%] left-[20%] w-[30vw] h-[30vw] min-w-[300px] min-h-[300px] rounded-full bg-indigo-900/10 blur-[100px]"></div>
         <div className="absolute bottom-[20%] right-[20%] w-[30vw] h-[30vw] min-w-[300px] min-h-[300px] rounded-full bg-fuchsia-900/10 blur-[100px]"></div>
      </div>

      {/* Sidebar Navigation */}
      <div className="w-64 bg-slate-900/40 backdrop-blur-xl border-r border-slate-800/50 flex flex-col z-10">
        <div className="h-20 flex items-center px-6 border-b border-slate-800/50">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <span className="text-lg font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">BAKAME.OS</span>
          </div>
        </div>
        
        <div className="flex-1 py-6 px-4 space-y-2">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 ${activeTab === 'dashboard' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-sm' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'}`}
          >
            <LayoutDashboard className="w-5 h-5" />
            <span className="font-medium">Metrics Core</span>
          </button>
          
          <button
            onClick={() => setActiveTab('sessions')}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 ${activeTab === 'sessions' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-sm' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'}`}
          >
            <Database className="w-5 h-5" />
            <span className="font-medium">Voice Logs</span>
          </button>

          <button
            onClick={() => setActiveTab('curriculum')}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 ${activeTab === 'curriculum' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-sm' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'}`}
          >
            <Shield className="w-5 h-5" />
            <span className="font-medium">Rules Engine</span>
          </button>
        </div>

        <div className="p-4 border-t border-slate-800/50">
          <button
            onClick={handleLogout}
            className="w-full flex items-center space-x-3 px-4 py-3 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-xl transition-all duration-200"
          >
            <LogOut className="w-5 h-5" />
            <span className="font-medium">Terminate Session</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-full z-10">
        
        {/* Top Header */}
        <header className="h-20 flex items-center justify-between px-8 bg-slate-900/20 backdrop-blur-md border-b border-slate-800/50">
          <div className="flex items-center text-slate-400">
            <span className="text-sm font-medium">System Location</span>
            <span className="mx-2">/</span>
            <span className="text-sm font-semibold text-slate-200">
              {activeTab === 'dashboard' ? 'Metrics Core' : activeTab === 'sessions' ? 'Voice Logs' : 'Rules Engine'}
            </span>
          </div>
          
          <div className="flex items-center space-x-4">
             <button
                onClick={handleExportCSV}
                disabled={loading}
                className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 hover:border-slate-600 px-4 py-2.5 rounded-xl text-sm font-medium flex items-center space-x-2 transition-all"
              >
                <Download className="h-4 w-4 text-indigo-400" />
                <span>{loading ? 'Extracting...' : 'Export Telemetry'}</span>
            </button>
            <div className="flex items-center space-x-3 pl-4 border-l border-slate-800">
              <div className="text-right hidden md:block">
                <div className="text-sm font-bold text-white">Admin Operator</div>
                <div className="text-xs text-emerald-400 flex items-center justify-end"><div className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1.5"></div> Online</div>
              </div>
              <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 font-bold">
                AO
              </div>
            </div>
          </div>
        </header>

        {/* Dynamic Canvas */}
        <main className="flex-1 overflow-y-auto p-8 scroll-smooth custom-scrollbar">
          <div className="max-w-7xl mx-auto">
            
            {activeTab === 'dashboard' && (
              <div className="space-y-8 animate-in fade-in zoom-in-95 duration-300">
                {/* Metrics Row */}
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    { title: "Total Users", icon: Users, value: stats?.unique_users || 0, color: "text-blue-400", bg: "bg-blue-500/10" },
                    { title: "Voice Sessions", icon: Phone, value: stats?.total_sessions || 0, color: "text-purple-400", bg: "bg-purple-500/10" },
                    { title: "24h Volume", icon: Activity, value: stats?.recent_sessions_24h || 0, color: "text-emerald-400", bg: "bg-emerald-500/10" },
                    { title: "Active AI Agents", icon: Zap, value: stats?.module_statistics ? Object.keys(stats.module_statistics).length : 0, color: "text-amber-400", bg: "bg-amber-500/10" }
                  ].map((stat, i) => (
                    <div key={i} className="bg-white/5 border border-white/5 rounded-2xl p-6 backdrop-blur-xl relative overflow-hidden group hover:bg-white/10 transition-all duration-300">
                      <div className={`absolute -right-6 -top-6 w-24 h-24 rounded-full ${stat.bg} blur-2xl group-hover:scale-150 transition-transform duration-500`}></div>
                      <div className="flex items-center space-x-4 relative z-10">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${stat.bg} border border-white/5`}>
                          <stat.icon className={`w-6 h-6 ${stat.color}`} />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-400">{stat.title}</p>
                          <p className="text-2xl font-bold text-white mt-0.5">{stat.value.toLocaleString()}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Charts Row */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2 bg-white/5 border border-white/5 rounded-2xl p-6 backdrop-blur-xl">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-lg font-semibold text-white">Network Traffic Pipeline</h3>
                      <span className="text-xs font-medium px-2.5 py-1 bg-indigo-500/20 text-indigo-300 rounded-full border border-indigo-500/20">Live Sync</span>
                    </div>
                    <div className="h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={areaData}>
                          <defs>
                            <linearGradient id="colorSessions" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                              <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                          <XAxis dataKey="name" stroke="#ffffff40" tick={{fill: '#ffffff60', fontSize: 12}} tickLine={false} axisLine={false} />
                          <YAxis stroke="#ffffff40" tick={{fill: '#ffffff60', fontSize: 12}} tickLine={false} axisLine={false} />
                          <Tooltip 
                            contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)' }}
                            itemStyle={{ color: '#e2e8f0' }}
                          />
                          <Area type="monotone" dataKey="sessions" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorSessions)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="bg-white/5 border border-white/5 rounded-2xl p-6 backdrop-blur-xl">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-lg font-semibold text-white">Ingress Protocols</h3>
                    </div>
                    <div className="h-72 flex items-center justify-center relative">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={interactionTypeData}
                            cx="50%"
                            cy="50%"
                            innerRadius={70}
                            outerRadius={90}
                            paddingAngle={5}
                            dataKey="value"
                            stroke="none"
                          >
                            {interactionTypeData.map((_, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip 
                            contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                            itemStyle={{ color: '#e2e8f0' }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                      {/* Center text for donut */}
                      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                        <span className="text-3xl font-bold text-white">1k+</span>
                        <span className="text-xs text-slate-400">Total</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Horizontal Bar Chart Row */}
                <div className="bg-white/5 border border-white/5 rounded-2xl p-6 backdrop-blur-xl">
                   <div className="flex items-center justify-between mb-6">
                      <h3 className="text-lg font-semibold text-white">AI Agent Utilization</h3>
                    </div>
                    <div className="h-80">
                       <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={moduleUsageData} layout="vertical" margin={{ top: 0, right: 30, left: 20, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" horizontal={true} vertical={false} />
                          <XAxis type="number" stroke="#ffffff40" tick={{fill: '#ffffff60', fontSize: 12}} tickLine={false} axisLine={false} />
                          <YAxis dataKey="name" type="category" stroke="#ffffff40" tick={{fill: '#ffffff90', fontSize: 13, fontWeight: 500}} tickLine={false} axisLine={false} width={100} />
                          <Tooltip 
                            cursor={{fill: 'rgba(255,255,255,0.05)'}}
                            contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                          />
                          <Bar dataKey="Usage" fill="#a855f7" radius={[0, 6, 6, 0]} barSize={32}>
                            {moduleUsageData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                </div>
              </div>
            )}

            {activeTab === 'sessions' && (
              <div className="bg-white/5 border border-white/5 rounded-2xl shadow-xl backdrop-blur-xl overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="px-6 py-5 border-b border-white/5 flex items-center justify-between bg-slate-900/40">
                  <h3 className="text-xl font-semibold text-white flex items-center">
                    <Clock className="w-5 h-5 mr-3 text-indigo-400" />
                    Real-time Voice Telemetry
                  </h3>
                  <div className="relative">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
                    <input type="text" placeholder="Search transcripts..." className="pl-9 pr-4 py-2 bg-slate-800/50 border border-slate-700/50 rounded-lg text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 w-64 transition-all" />
                  </div>
                </div>
                
                {/* Student Filter Bar */}
                <div className="px-6 py-3 border-b border-white/5 bg-slate-900/20 flex flex-wrap gap-2">
                  <button 
                    onClick={() => setSelectedStudent(null)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${!selectedStudent ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}
                  >
                    Show All
                  </button>
                  {uniqueStudents.map(phone => (
                    <button
                      key={phone}
                      onClick={() => setSelectedStudent(phone)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${selectedStudent === phone ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}
                    >
                      {phone}
                    </button>
                  ))}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-900/60 border-b border-white/5">
                        <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider w-40">Identity</th>
                        <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider w-32">Agent</th>
                        <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider w-24">Vector</th>
                        <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Transcript Synopsis</th>
                        <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider text-right w-48">Event Horizon</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {displayedSessions.map((session, i) => (
                        <tr key={session.id} className="hover:bg-white/[0.02] transition-colors duration-150">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-medium text-slate-200">{session.phone_number}</div>
                            <div className="text-xs text-slate-500 font-mono mt-0.5">{session.session_id}</div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 capitalize">
                              {session.module_name}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-semibold tracking-wide ${session.interaction_type.toLowerCase() === 'voice' ? 'text-amber-400 bg-amber-400/10' : 'text-emerald-400 bg-emerald-400/10'}`}>
                              {session.interaction_type}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="text-sm text-slate-300 mb-1 max-w-xl truncate border-l-2 border-slate-700 pl-3">"{session.user_input}"</div>
                            <div className="text-sm text-indigo-300 max-w-xl truncate border-l-2 border-indigo-500/50 pl-3">"{session.ai_response}"</div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-slate-500 tabular-nums">
                            {new Date(session.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit', second:'2-digit'})}
                          </td>
                        </tr>
                      ))}
                      {sessions.length === 0 && (
                        <tr>
                          <td colSpan={5} className="px-6 py-12 text-center text-slate-500 text-sm">
                            <div className="mx-auto w-12 h-12 rounded-full border-2 border-dashed border-slate-700 flex items-center justify-center mb-3">
                              <Database className="w-5 h-5 text-slate-600" />
                            </div>
                            No telemetry packets detected in the current horizon.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'curriculum' && (
              <div className="space-y-6 animate-in fade-in zoom-in-95 duration-300">
                <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between backdrop-blur-xl">
                  <div>
                    <h3 className="text-xl font-bold text-white mb-1">Pedagogical Constraints Engine</h3>
                    <p className="text-sm text-indigo-200/70">{curriculum?.alignment_notes || "All agents operating within REB specifications."}</p>
                  </div>
                  <div className="mt-4 sm:mt-0 flex items-center space-x-2 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
                    <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></div>
                    <span className="text-xs font-bold text-emerald-400 tracking-wide uppercase">Engine Active</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {curriculum?.curriculum_standards?.map((standard: CurriculumStandard, index: number) => (
                    <div key={index} className="bg-white/5 border border-white/5 rounded-2xl p-6 backdrop-blur-xl hover:bg-white/10 transition-all group">
                      <div className="flex items-center justify-between mb-5">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center border border-slate-700">
                             <span className="text-lg font-bold text-white">{standard.subject.charAt(0)}</span>
                          </div>
                          <div>
                            <h4 className="text-lg font-semibold text-white leading-none mb-1">{standard.subject}</h4>
                            <span className="text-xs font-medium text-slate-400">{standard.grade_level}</span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="space-y-5">
                        <div className="bg-slate-900/50 rounded-xl p-4 border border-white/5">
                          <h5 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center"><FileText className="w-3.5 h-3.5 mr-1.5" /> Mandated Standards</h5>
                          <ul className="space-y-2">
                            {standard.standards.map((std: string, idx: number) => (
                              <li key={idx} className="flex items-start text-sm text-slate-300">
                                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-indigo-400 mr-2.5 flex-shrink-0 shadow-[0_0_8px_rgba(129,140,248,0.6)]"></span>
                                {std}
                              </li>
                            ))}
                          </ul>
                        </div>
                        
                        <div>
                          <h5 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center"><Shield className="w-3.5 h-3.5 mr-1.5" /> Active Heuristics</h5>
                          <div className="inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-medium bg-purple-500/10 text-purple-300 border border-purple-500/20 shadow-inner shadow-purple-500/10">
                            {standard.bakame_approach}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {(!curriculum?.curriculum_standards || curriculum?.curriculum_standards.length === 0) && (
                     <div className="col-span-full py-12 text-center text-slate-500 border border-dashed border-white/10 rounded-2xl">
                        No active heuristics loaded.
                     </div>
                  )}
                </div>
              </div>
            )}

          </div>
        </main>
      </div>
    </div>
  )
}

export default App
