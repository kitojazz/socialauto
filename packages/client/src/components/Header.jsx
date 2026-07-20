import { useState } from 'react'
import { Calendar, Bell, Search, ChevronDown, Wifi, WifiOff } from 'lucide-react'

export default function Header({ timeRange, setTimeRange }) {
  const [apiStatus] = useState('connected')

  const ranges = [
    { label: '7D', value: '7d' },
    { label: '30D', value: '30d' },
    { label: '90D', value: '90d' },
    { label: 'Año', value: '1y' },
  ]

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-surface/80 backdrop-blur-xl">
      <div className="flex items-center justify-between px-6 py-3">
        {/* Left: Logo + Nav */}
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-neon-purple to-neon-cyan flex items-center justify-center">
              <span className="text-white font-bold text-sm">SA</span>
            </div>
            <span className="font-bold text-text-primary text-lg tracking-tight">SocialAuto</span>
          </div>

          <nav className="hidden md:flex items-center gap-1">
            {['Dashboard', 'Posts', 'Accounts', 'Automation'].map((item) => (
              <button
                key={item}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                  item === 'Dashboard'
                    ? 'bg-neon-purple/15 text-neon-purple'
                    : 'text-text-secondary hover:text-text-primary hover:bg-surface-2'
                }`}
              >
                {item}
              </button>
            ))}
          </nav>
        </div>

        {/* Right: Time range + Status + Avatar */}
        <div className="flex items-center gap-4">
          {/* Time Range Selector */}
          <div className="flex items-center bg-surface-2 rounded-xl p-1 border border-border">
            {ranges.map((r) => (
              <button
                key={r.value}
                onClick={() => setTimeRange(r.value)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  timeRange === r.value
                    ? 'bg-neon-purple text-white shadow-lg shadow-neon-purple/20'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          {/* API Status */}
          <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
            apiStatus === 'connected'
              ? 'bg-neon-green-dim text-neon-green'
              : 'bg-red-500/10 text-neon-red'
          }`}>
            {apiStatus === 'connected' ? <Wifi size={12} /> : <WifiOff size={12} />}
            {apiStatus === 'connected' ? 'APIs OK' : 'Offline'}
          </div>

          {/* Notifications */}
          <button className="relative p-2 rounded-xl hover:bg-surface-2 transition-colors">
            <Bell size={18} className="text-text-secondary" />
            <span className="absolute top-1 right-1 w-2 h-2 bg-neon-pink rounded-full" />
          </button>

          {/* Avatar */}
          <div className="flex items-center gap-2 pl-3 border-l border-border">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-neon-purple to-neon-pink flex items-center justify-center">
              <span className="text-white text-xs font-bold">KR</span>
            </div>
            <div className="hidden lg:block">
              <p className="text-xs font-semibold text-text-primary leading-none">Kito</p>
              <p className="text-[10px] text-text-muted mt-0.5">Solopreneur</p>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
