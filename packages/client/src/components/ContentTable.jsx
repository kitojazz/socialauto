import { useState } from 'react'
import {
  Share2, Mail, RefreshCw, BarChart3,
  MoreHorizontal, ArrowUpRight, ExternalLink,
  AlertCircle, CheckCircle2, Clock, Loader2
} from 'lucide-react'

const statusStyles = {
  published:  { icon: CheckCircle2, bg: 'bg-neon-green-dim', text: 'text-neon-green', label: 'Publicado' },
  scheduled:  { icon: Clock,       bg: 'bg-[rgba(234,179,8,0.1)]', text: 'text-neon-yellow', label: 'Programado' },
  publishing: { icon: Loader2,     bg: 'bg-[rgba(59,130,246,0.1)]', text: 'text-[#60a5fa]', label: 'Publicando' },
  draft:      { icon: AlertCircle, bg: 'bg-surface-3', text: 'text-text-muted', label: 'Borrador' },
  failed:     { icon: AlertCircle, bg: 'bg-[rgba(239,68,68,0.1)]', text: 'text-neon-red', label: 'Falló' },
}

const platformStyles = {
  YouTube:   'bg-[rgba(239,68,68,0.15)] text-red-400',
  Instagram: 'bg-gradient-to-r from-purple-500/20 to-pink-500/20 text-pink-300',
  TikTok:    'bg-white/10 text-white',
  Twitter:   'bg-[rgba(59,130,246,0.15)] text-blue-400',
  Email:     'bg-[rgba(6,182,212,0.15)] text-neon-cyan',
}

const impactStyles = {
  high:   'bg-neon-green-dim text-neon-green',
  medium: 'bg-[rgba(234,179,8,0.1)] text-neon-yellow',
  low:    'bg-surface-3 text-text-muted',
}

const webhookOptions = [
  { key: 'distribute', label: 'Distribuir en múltiples redes', icon: Share2 },
  { key: 'newsletter', label: 'Generar newsletter', icon: Mail },
  { key: 'recycle',    label: 'Reciclar como hilo', icon: RefreshCw },
  { key: 'analytics',  label: 'Analytics detallado', icon: BarChart3 },
]

function WebhookButton({ post }) {
  const [open, setOpen] = useState(false)
  const [firing, setFiring] = useState(null)

  const fireWebhook = async (action) => {
    setFiring(action)
    console.log(`[n8n Webhook] POST /webhook/${action}`, { post_id: post.id, title: post.title, platform: post.platform })
    await new Promise(r => setTimeout(r, 1200))
    setFiring(null)
    setOpen(false)
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="p-1.5 rounded-lg text-text-muted hover:text-neon-purple hover:bg-neon-purple/10 transition-all"
      >
        <MoreHorizontal size={14} />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full mt-1 w-56 bg-surface-2 border border-border-light rounded-xl shadow-2xl z-50 overflow-hidden">
            <div className="p-1.5">
              {webhookOptions.map((opt) => {
                const Icon = opt.icon
                const isActive = firing === opt.key
                return (
                  <button
                    key={opt.key}
                    onClick={() => fireWebhook(opt.key)}
                    disabled={isActive}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-3 transition-all disabled:opacity-50"
                  >
                    {isActive ? (
                      <div className="w-3.5 h-3.5 border-2 border-neon-purple/30 border-t-neon-purple rounded-full animate-spin" />
                    ) : (
                      <Icon size={13} className="text-text-muted" />
                    )}
                    {isActive ? 'Ejecutando...' : opt.label}
                    {!isActive && <ArrowUpRight size={10} className="ml-auto text-text-muted" />}
                  </button>
                )
              })}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default function ContentTable({ data }) {
  const [filter, setFilter] = useState('all')
  const filtered = filter === 'all' ? data : data.filter(d => d.status === filter)

  return (
    <div className="bg-surface border border-border rounded-2xl overflow-hidden">
      <div className="flex items-center justify-between p-5 pb-0">
        <div>
          <h3 className="text-base font-bold text-text-primary">Contenido</h3>
          <p className="text-xs text-text-muted mt-0.5">Videos y posts de tus cuentas conectadas</p>
        </div>
        <div className="flex items-center gap-1 bg-surface-2 rounded-lg p-0.5 border border-border">
          {['all', 'published', 'failed'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                filter === f
                  ? 'bg-neon-purple/15 text-neon-purple'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {f === 'all' ? 'Todos' : statusStyles[f]?.label || f}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto mt-4">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border">
              <th className="text-left px-5 py-3 text-[10px] font-bold text-text-muted uppercase tracking-wider">Título</th>
              <th className="text-left px-5 py-3 text-[10px] font-bold text-text-muted uppercase tracking-wider">Plataforma</th>
              <th className="text-left px-5 py-3 text-[10px] font-bold text-text-muted uppercase tracking-wider">Estado</th>
              <th className="text-left px-5 py-3 text-[10px] font-bold text-text-muted uppercase tracking-wider">Impacto</th>
              <th className="text-left px-5 py-3 text-[10px] font-bold text-text-muted uppercase tracking-wider">Métricas</th>
              <th className="text-left px-5 py-3 text-[10px] font-bold text-text-muted uppercase tracking-wider">Fecha</th>
              <th className="text-right px-5 py-3 text-[10px] font-bold text-text-muted uppercase tracking-wider">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((post) => {
              const status = statusStyles[post.status] || statusStyles.draft
              const StatusIcon = status.icon

              return (
                <tr key={post.id} className="border-b border-border/50 hover:bg-surface-2/50 transition-colors group">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      {post.thumbnail && (
                        <img src={post.thumbnail} alt="" className="w-10 h-7 rounded object-cover" />
                      )}
                      <div>
                        <span className="text-sm font-semibold text-text-primary group-hover:text-neon-purple transition-colors cursor-pointer">
                          {post.title}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold ${platformStyles[post.platform] || 'bg-surface-3 text-text-secondary'}`}>
                      {post.platform}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold ${status.bg} ${status.text}`}>
                      <StatusIcon size={10} className={post.status === 'publishing' ? 'animate-spin' : ''} />
                      {status.label}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${impactStyles[post.impact]}`}>
                      {post.impact}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    {post.views != null ? (
                      <div className="text-xs text-text-secondary">
                        <span className="font-semibold text-text-primary">{post.views.toLocaleString()}</span> views
                        {post.engagement && (
                          <span className="ml-2 text-neon-green">{post.engagement}</span>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-text-muted">—</span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-text-muted">
                    {post.date || '—'}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="flex items-center justify-end gap-1">
                      {post.youtube_url && (
                        <a
                          href={post.youtube_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-lg text-text-muted hover:text-neon-red hover:bg-red-500/10 transition-all"
                          title="Ver en YouTube"
                        >
                          <ExternalLink size={13} />
                        </a>
                      )}
                      <WebhookButton post={post} />
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12 text-text-muted">
          <p className="text-sm">No hay contenido</p>
        </div>
      )}
    </div>
  )
}
