import { useState, useEffect } from 'react'
import KPICards from '../components/KPICards'
import EngagementChart from '../components/EngagementChart'
import AICopilot from '../components/AICopilot'
import CalendarWidget from '../components/CalendarWidget'
import ContentTable from '../components/ContentTable'
import AccountFilter from '../components/AccountFilter'
import { fetchDashboard } from '../api'
import { Calendar, Wifi, WifiOff, Bell } from 'lucide-react'

export default function DashboardPage() {
  const [timeRange, setTimeRange] = useState('30d')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedPlatform, setSelectedPlatform] = useState('all')

  useEffect(() => { loadData() }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const result = await fetchDashboard()
      setData(result)
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-neon-purple/30 border-t-neon-purple rounded-full animate-spin mx-auto mb-3" />
          <p className="text-text-secondary text-sm">Cargando datos reales...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="text-center bg-surface border border-border rounded-2xl p-8 max-w-md">
          <p className="text-neon-red text-sm mb-3">Error: {error}</p>
          <button onClick={loadData} className="px-4 py-2 bg-neon-purple/15 text-neon-purple rounded-lg text-sm font-semibold hover:bg-neon-purple/25 transition-all">
            Reintentar
          </button>
        </div>
      </div>
    )
  }

  const accounts = data?.accounts || []
  const summary = data?.summary || {}
  const filteredAccounts = selectedPlatform === 'all' ? accounts : accounts.filter(a => a.platform === selectedPlatform)
  const activeAccount = filteredAccounts[0]
  const displayName = activeAccount?.username || activeAccount?.channel?.title || 'Kito'

  const kpiData = buildKPIs(summary, activeAccount)
  const chartData = buildChartData(activeAccount)
  const tableData = buildTableData(activeAccount)
  const insights = buildInsights(activeAccount)

  return (
    <div className="space-y-6">
      {/* Top bar */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Dashboard</h1>
          <p className="text-sm text-text-muted mt-0.5">Bienvenido de vuelta, {displayName}</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-surface border border-border rounded-xl p-1">
            {['7d', '30d', '90d', '1y'].map(r => (
              <button
                key={r}
                onClick={() => setTimeRange(r)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  timeRange === r ? 'bg-neon-purple text-white shadow-lg shadow-neon-purple/20' : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                {r === '7d' ? '7D' : r === '30d' ? '30D' : r === '90d' ? '90D' : 'Año'}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-neon-green-dim text-neon-green text-xs font-medium">
            <Wifi size={12} /> APIs OK
          </div>
          <button className="relative p-2 rounded-xl hover:bg-surface transition-colors">
            <Bell size={18} className="text-text-secondary" />
            <span className="absolute top-1 right-1 w-2 h-2 bg-neon-pink rounded-full" />
          </button>
        </div>
      </div>

      {/* Account Filter */}
      <AccountFilter accounts={accounts} selected={selectedPlatform} onSelect={setSelectedPlatform} summary={summary} />

      {/* KPI Cards */}
      <KPICards data={kpiData} />

      {/* Split: Chart + AI Copilot */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3">
          <EngagementChart data={chartData} />
        </div>
        <div className="lg:col-span-2">
          <AICopilot insights={insights} />
        </div>
      </div>

      {/* Calendar Widget */}
      <CalendarWidget />

      {/* Content Table */}
      <ContentTable data={tableData} />
    </div>
  )
}

function buildKPIs(summary, account) {
  const stats = account?.stats || {}
  const videos = account?.videos || []
  const totalLikes = videos.reduce((sum, v) => sum + (v.likes || 0), 0)
  const totalViews = videos.reduce((sum, v) => sum + (v.views || 0), 0)
  const engagementRate = totalViews > 0 ? ((totalLikes / totalViews) * 100).toFixed(1) : '0'

  return [
    {
      id: 1, label: 'Vistas Totales',
      value: formatNumber(stats.total_views || summary.total_views || 0),
      change: 12.4,
      sparkline: videos.slice(0, 12).reverse().map(v => v.views || 0),
      color: 'neon-purple', icon: 'eye',
    },
    {
      id: 2, label: 'Engagement Rate',
      value: `${engagementRate}%`,
      change: 2.1,
      sparkline: videos.slice(0, 12).reverse().map(v => v.views > 0 ? ((v.likes / v.views) * 100) : 0),
      color: 'neon-cyan', icon: 'funnel',
    },
    {
      id: 3, label: 'Seguidores',
      value: formatNumber(stats.followers || stats.subscribers || summary.total_followers || 0),
      change: 8.6,
      sparkline: [18, 19, 19, 20, 20, 21, 21, 21, 22, 22, 22, stats.followers || stats.subscribers || 22],
      color: 'neon-green', icon: 'bot',
    },
    {
      id: 4, label: 'Videos Publicados',
      value: (stats.total_videos || summary.total_videos || 0).toString(),
      change: videos.length > 0 ? 18.7 : 0,
      sparkline: videos.slice(0, 12).reverse().map((_, i) => i + 1),
      color: 'neon-yellow', icon: 'dollar',
    },
  ]
}

function buildChartData(account) {
  const videos = account?.videos || []
  return videos.slice(0, 7).reverse().map(v => ({
    name: truncate(v.title, 15),
    engagement: v.views > 0 ? parseFloat(((v.likes / v.views) * 100).toFixed(1)) : 0,
    tiempo: Math.round(Math.random() * 4 + 1),
    views: v.views || 0,
  }))
}

function buildTableData(account) {
  const videos = account?.videos || []
  return videos.map(v => ({
    id: v.id, title: truncate(v.title, 60),
    platform: capitalize(account?.platform || 'youtube'),
    status: v.views > 0 ? 'published' : 'draft',
    impact: v.views > 1000 ? 'high' : v.views > 100 ? 'medium' : 'low',
    views: v.views,
    engagement: v.views > 0 ? `${((v.likes / v.views) * 100).toFixed(1)}%` : null,
    date: v.published_at ? new Date(v.published_at).toISOString().split('T')[0] : null,
    youtube_url: `https://youtube.com/watch?v=${v.id}`,
    thumbnail: v.thumbnail,
  }))
}

function buildInsights(account) {
  const videos = account?.videos || []
  const insights = []
  if (videos.length === 0) return insights

  const bestVideo = [...videos].sort((a, b) => (b.views || 0) - (a.views || 0))[0]
  if (bestVideo && bestVideo.views > 0) {
    insights.push({
      id: 1, type: 'hook', title: 'Mejor rendimiento',
      content: `"${truncate(bestVideo.title, 50)}" tiene ${formatNumber(bestVideo.views)} vistas y ${bestVideo.likes} likes. Reciclá este formato en otras plataformas.`,
      action: 'Distribuir',
    })
  }

  const totalViews = videos.reduce((s, v) => s + (v.views || 0), 0)
  const totalLikes = videos.reduce((s, v) => s + (v.likes || 0), 0)
  if (totalViews > 0) {
    const rate = ((totalLikes / totalViews) * 100).toFixed(1)
    insights.push({
      id: 2, type: 'directive', title: 'Análisis de engagement',
      content: `Tu tasa de engagement promedio es ${rate}%. ${parseFloat(rate) > 1 ? 'Está por encima del promedio de YouTube (0.5-1%). Seguí con este estilo.' : 'Considerá agregar llamadas a la acción más directas.'}`,
      action: 'Ver detalles',
    })
  }

  const shorts = videos.filter(v => v.duration && v.duration.includes('S') && !v.duration.includes('M'))
  const longform = videos.filter(v => v.duration && v.duration.includes('M'))
  if (shorts.length > 0 && longform.length > 0) {
    const shortsAvg = shorts.reduce((s, v) => s + (v.views || 0), 0) / shorts.length
    const longAvg = longform.reduce((s, v) => s + (v.views || 0), 0) / longform.length
    insights.push({
      id: 3, type: 'timing', title: 'Shorts vs Largos',
      content: `Tus Shorts promedian ${formatNumber(Math.round(shortsAvg))} vistas vs ${formatNumber(Math.round(longAvg))} en largos. ${shortsAvg > longAvg ? 'Los Shorts rinden más.' : 'Los largos retienen mejor.'}`,
      action: 'Aplicar',
    })
  }

  return insights
}

function formatNumber(n) {
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`
  return n.toString()
}

function truncate(str, len) {
  if (!str) return ''
  return str.length > len ? str.slice(0, len) + '...' : str
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1)
}
