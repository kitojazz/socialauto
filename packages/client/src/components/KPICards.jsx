import { TrendingUp, TrendingDown, Eye, Filter, Bot, DollarSign } from 'lucide-react'

const iconMap = {
  eye: Eye,
  funnel: Filter,
  bot: Bot,
  dollar: DollarSign,
}

const colorStyles = {
  'neon-purple': {
    bg: 'bg-neon-purple/10',
    text: 'text-neon-purple',
    stroke: '#a855f7',
    hoverGlow: 'from-neon-purple/5',
  },
  'neon-cyan': {
    bg: 'bg-[rgba(6,182,212,0.1)]',
    text: 'text-neon-cyan',
    stroke: '#06b6d4',
    hoverGlow: 'from-neon-cyan/5',
  },
  'neon-green': {
    bg: 'bg-neon-green-dim',
    text: 'text-neon-green',
    stroke: '#22c55e',
    hoverGlow: 'from-neon-green/5',
  },
  'neon-yellow': {
    bg: 'bg-[rgba(234,179,8,0.1)]',
    text: 'text-neon-yellow',
    stroke: '#eab308',
    hoverGlow: 'from-neon-yellow/5',
  },
}

function Sparkline({ data, color, width = 120, height = 36 }) {
  const min = Math.min(...data)
  const max = Math.max(...data)
  const range = max - min || 1
  const strokeColor = colorStyles[color].stroke

  const points = data.map((val, i) => {
    const x = (i / (data.length - 1)) * width
    const y = height - ((val - min) / range) * (height - 4) - 2
    return `${x},${y}`
  }).join(' ')

  const areaPoints = `0,${height} ${points} ${width},${height}`
  const gradId = `spark-${color}`

  return (
    <svg width={width} height={height} className="overflow-visible">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strokeColor} stopOpacity="0.3" />
          <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={areaPoints} fill={`url(#${gradId})`} />
      <polyline
        points={points}
        fill="none"
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx={(data.length - 1) / (data.length - 1) * width}
        cy={height - ((data[data.length - 1] - min) / range) * (height - 4) - 2}
        r="3"
        fill={strokeColor}
      />
    </svg>
  )
}

export default function KPICards({ data }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {data.map((kpi) => {
        const Icon = iconMap[kpi.icon]
        const cs = colorStyles[kpi.color]
        const isPositive = kpi.change > 0

        return (
          <div
            key={kpi.id}
            className={`group relative bg-surface border border-border rounded-2xl p-5 hover:border-border-light hover:bg-surface-2 transition-all duration-300 cursor-pointer overflow-hidden`}
          >
            <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-br ${cs.hoverGlow} to-transparent pointer-events-none`} />

            <div className="relative flex items-start justify-between mb-4">
              <div className={`w-10 h-10 rounded-xl ${cs.bg} flex items-center justify-center`}>
                <Icon size={18} className={cs.text} />
              </div>
              <Sparkline data={kpi.sparkline} color={kpi.color} />
            </div>

            <div className="relative">
              <p className="text-text-muted text-xs font-medium uppercase tracking-wider mb-1">{kpi.label}</p>
              <div className="flex items-end gap-2">
                <p className="text-2xl font-bold text-text-primary tracking-tight">{kpi.value}</p>
                <div className={`flex items-center gap-0.5 text-xs font-semibold mb-1 ${isPositive ? 'text-neon-green' : 'text-neon-red'}`}>
                  {isPositive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                  {isPositive ? '+' : ''}{kpi.change}%
                </div>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
