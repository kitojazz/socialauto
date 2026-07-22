import { Video, Camera, Music, CheckCircle2, AlertTriangle, Clock, ExternalLink, RefreshCw, Trash2 } from 'lucide-react'

const platformStyles = {
  youtube: {
    icon: Video,
    label: 'YouTube',
    color: 'text-red-400',
    bg: 'bg-red-500/15',
    gradient: 'from-red-600 to-red-500',
    border: 'border-red-500/30',
    glow: 'from-red-500/5',
    description: 'Videos, Shorts y transmisiones',
    oauthPath: '/accounts/connect?platform=youtube',
  },
  instagram: {
    icon: Camera,
    label: 'Instagram',
    color: 'text-pink-400',
    bg: 'bg-pink-500/15',
    gradient: 'from-purple-500 to-pink-500',
    border: 'border-pink-500/30',
    glow: 'from-pink-500/5',
    description: 'Reels, Stories y posts',
    oauthPath: '/accounts/connect?platform=instagram',
  },
  tiktok: {
    icon: Music,
    label: 'TikTok',
    color: 'text-white',
    bg: 'bg-white/10',
    gradient: 'from-white to-zinc-300',
    border: 'border-white/20',
    glow: 'from-white/5',
    description: 'Videos cortos y trending',
    oauthPath: '/accounts/connect?platform=tiktok',
  },
}

function TokenBadge({ expired, expires_soon }) {
  if (expired) {
    return (
      <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-neon-red/15 text-neon-red text-[10px] font-bold">
        <AlertTriangle size={10} /> Expirado
      </span>
    )
  }
  if (expires_soon) {
    return (
      <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-neon-yellow/15 text-neon-yellow text-[10px] font-bold">
        <Clock size={10} /> Por expirar
      </span>
    )
  }
  return (
    <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-neon-green-dim text-neon-green text-[10px] font-bold">
      <CheckCircle2 size={10} /> Activo
    </span>
  )
}

export default function AccountCard({ platformData, variant = 'compact', onDisconnect }) {
  const config = platformStyles[platformData.platform]
  if (!config) return null

  const Icon = config.icon
  const isConnected = platformData.connected
  const account = platformData.account || platformData
  const username = account.username || platformData.username || '—'
  const accountId = account.id || platformData.accountId
  const createdAt = account.created_at || account.tokenExpiresAt || null

  // Token status
  const tokenExpires = account.tokenExpiresAt ? new Date(account.tokenExpiresAt) : null
  const expired = tokenExpires ? tokenExpires < new Date() : false
  const expires_soon = tokenExpires ? !expired && (tokenExpires.getTime() - Date.now()) < 7 * 24 * 60 * 60 * 1000 : false

  // Wide card for individual platform tabs
  if (variant === 'wide') {
    return (
      <div className={`relative bg-surface border rounded-2xl overflow-hidden transition-all ${
        isConnected ? `border-border-light hover:${config.border}` : 'border-border hover:border-border-light'
      }`}>
        {isConnected && (
          <div className={`absolute inset-0 bg-gradient-to-br ${config.glow} to-transparent pointer-events-none`} />
        )}

        <div className="relative p-6">
          {/* Header */}
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-center gap-4">
              <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${config.gradient} flex items-center justify-center shadow-lg`}>
                <Icon size={26} className={platformData.platform === 'tiktok' ? 'text-black' : 'text-white'} />
              </div>
              <div>
                <h3 className="text-xl font-bold text-text-primary">{config.label}</h3>
                <p className="text-sm text-text-muted mt-0.5">{config.description}</p>
              </div>
            </div>
            {isConnected ? (
              <TokenBadge expired={expired} expires_soon={expires_soon} />
            ) : (
              <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-3 text-text-muted text-[10px] font-bold">
                Desconectado
              </span>
            )}
          </div>

          {isConnected ? (
            <>
              {/* Stats grid */}
              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="bg-surface-2 rounded-xl p-4">
                  <p className="text-[11px] text-text-muted font-medium uppercase tracking-wide">Usuario</p>
                  <p className="text-sm font-bold text-text-primary mt-1 truncate">{username}</p>
                </div>
                <div className="bg-surface-2 rounded-xl p-4">
                  <p className="text-[11px] text-text-muted font-medium uppercase tracking-wide">Plataforma ID</p>
                  <p className="text-sm font-bold text-text-primary mt-1 truncate">{platformData.platformUserId || accountId || '—'}</p>
                </div>
                <div className="bg-surface-2 rounded-xl p-4">
                  <p className="text-[11px] text-text-muted font-medium uppercase tracking-wide">Token</p>
                  <p className="text-sm font-bold text-text-primary mt-1">
                    {createdAt
                      ? new Date(createdAt).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })
                      : '—'}
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                <a
                  href={`/api/v1/accounts/auth/${platformData.platform}`}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-neon-green-dim text-neon-green rounded-xl text-sm font-semibold hover:bg-neon-green/20 transition-all"
                >
                  <RefreshCw size={14} /> Reconectar
                </a>
                <button
                  onClick={() => onDisconnect?.(platformData)}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-text-muted hover:text-neon-red hover:bg-red-500/10 border border-border transition-all"
                >
                  <Trash2 size={14} /> Desconectar
                </button>
              </div>
            </>
          ) : (
            <div className="text-center py-8">
              <p className="text-sm text-text-secondary mb-4">No tenés {config.label} conectado</p>
              <a
                href={`/api/v1/accounts/auth/${platformData.platform}`}
                className={`inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r ${config.gradient} ${platformData.platform === 'tiktok' ? 'text-black' : 'text-white'} rounded-xl text-sm font-bold hover:shadow-lg transition-all`}
              >
                <ExternalLink size={16} /> Conectar {config.label}
              </a>
            </div>
          )}
        </div>
      </div>
    )
  }

  // Compact card for "Todas" tab (grid of 3)
  return (
    <div className={`relative bg-surface border rounded-2xl p-5 transition-all overflow-hidden ${
      isConnected ? 'border-border-light hover:border-neon-purple/30' : 'border-border hover:border-border-light'
    }`}>
      {isConnected && (
        <div className={`absolute inset-0 bg-gradient-to-br ${config.glow} to-transparent pointer-events-none`} />
      )}

      <div className="relative">
        <div className="flex items-center justify-between mb-3">
          <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${config.gradient} flex items-center justify-center shadow-lg`}>
            <Icon size={20} className={platformData.platform === 'tiktok' ? 'text-black' : 'text-white'} />
          </div>
          {isConnected ? (
            <TokenBadge expired={expired} expires_soon={expires_soon} />
          ) : (
            <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-3 text-text-muted text-[10px] font-bold">
              Desconectado
            </span>
          )}
        </div>

        <h3 className="text-base font-bold text-text-primary">{config.label}</h3>
        <p className="text-xs text-text-muted mt-0.5">{config.description}</p>

        {isConnected ? (
          <div className="mt-3 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-text-muted">Usuario</span>
              <span className="font-semibold text-text-primary truncate ml-2">{username}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-text-muted">Estado</span>
              <span className="font-semibold text-neon-green text-xs">Activo</span>
            </div>

            <div className="flex gap-2 pt-2">
              <a
                href={`/api/v1/accounts/auth/${platformData.platform}`}
                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 bg-neon-green-dim text-neon-green rounded-lg text-[11px] font-semibold hover:bg-neon-green/20 transition-all"
              >
                <RefreshCw size={11} /> Reconectar
              </a>
              <button
                onClick={() => onDisconnect?.(platformData)}
                className="p-1.5 rounded-lg text-text-muted hover:text-neon-red hover:bg-red-500/10 transition-all"
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-3">
            <a
              href={`/api/v1/accounts/auth/${platformData.platform}`}
              className={`flex items-center justify-center gap-2 w-full px-4 py-2 bg-gradient-to-r ${config.gradient} ${platformData.platform === 'tiktok' ? 'text-black' : 'text-white'} rounded-xl text-xs font-semibold hover:shadow-lg transition-all`}
            >
              <ExternalLink size={13} /> Conectar
            </a>
          </div>
        )}
      </div>
    </div>
  )
}
