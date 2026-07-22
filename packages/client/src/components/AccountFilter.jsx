import { Video, Camera, Music, Globe } from 'lucide-react'

const platformConfig = {
  all: { icon: Globe, label: 'Todas', color: 'neon-purple', bg: 'bg-neon-purple/15' },
  youtube: { icon: Video, label: 'YouTube', color: 'neon-red', bg: 'bg-red-500/15' },
  instagram: { icon: Camera, label: 'Instagram', color: 'neon-pink', bg: 'bg-pink-500/15' },
  tiktok: { icon: Music, label: 'TikTok', color: 'text-primary', bg: 'bg-white/10' },
}

export default function AccountFilter({ accounts, selected, onSelect, summary }) {
  const platforms = ['all', ...new Set(accounts.map(a => a.platform))]

  return (
    <div className="flex items-center justify-between flex-wrap gap-4">
      <div className="flex items-center gap-2 bg-surface border border-border rounded-2xl p-1.5">
        {platforms.map((p) => {
          const config = platformConfig[p] || platformConfig.all
          const Icon = config.icon
          const isActive = selected === p

          return (
            <button
              key={p}
              onClick={() => onSelect(p)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                isActive
                  ? `${config.bg} text-${config.color} shadow-lg`
                  : 'text-text-secondary hover:text-text-primary hover:bg-surface-2'
              }`}
            >
              <Icon size={16} />
              <span className="hidden sm:inline">{config.label}</span>
              {p !== 'all' && (
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-surface-3 text-text-muted">
                  {accounts.find(a => a.platform === p)?.stats?.total_videos || accounts.find(a => a.platform === p)?.stats?.videos || 0}
                </span>
              )}
            </button>
          )
        })}
      </div>

      <div className="hidden md:flex items-center gap-4 text-xs text-text-muted">
        <span>{summary.total_accounts} cuenta{summary.total_accounts !== 1 ? 's' : ''} conectada{summary.total_accounts !== 1 ? 's' : ''}</span>
        <span className="w-1 h-1 rounded-full bg-border" />
        <span>{formatNumber(summary.total_followers)} seguidores</span>
        <span className="w-1 h-1 rounded-full bg-border" />
        <span>{formatNumber(summary.total_views)} vistas totales</span>
      </div>
    </div>
  )
}

function formatNumber(n) {
  if (!n) return '0'
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`
  return n.toString()
}
