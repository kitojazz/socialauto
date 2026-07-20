import { useState } from 'react'
import { Sparkles, Lightbulb, Clock, Zap, Send, Copy, Check } from 'lucide-react'

const typeStyles = {
  hook: {
    icon: Lightbulb,
    iconBg: 'bg-neon-purple/15',
    iconText: 'text-neon-purple',
    badge: 'text-neon-purple',
    badgeLabel: 'Gancho',
  },
  directive: {
    icon: Zap,
    iconBg: 'bg-[rgba(6,182,212,0.15)]',
    iconText: 'text-neon-cyan',
    badge: 'text-neon-cyan',
    badgeLabel: 'Directiva',
  },
  timing: {
    icon: Clock,
    iconBg: 'bg-neon-green-dim',
    iconText: 'text-neon-green',
    badge: 'text-neon-green',
    badgeLabel: 'Timing',
  },
}

function InsightCard({ insight, onAction }) {
  const [copied, setCopied] = useState(false)
  const [acting, setActing] = useState(false)
  const ts = typeStyles[insight.type]
  const Icon = ts.icon

  const handleCopy = () => {
    navigator.clipboard.writeText(insight.content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleAction = async () => {
    setActing(true)
    await new Promise(r => setTimeout(r, 1500))
    setActing(false)
    onAction?.(insight)
  }

  return (
    <div className="bg-surface-2 border border-border rounded-xl p-4 hover:border-border-light transition-all group">
      <div className="flex items-start gap-3">
        <div className={`w-8 h-8 rounded-lg ${ts.iconBg} flex items-center justify-center shrink-0`}>
          <Icon size={14} className={ts.iconText} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5">
            <span className={`text-[10px] font-bold uppercase tracking-wider ${ts.badge}`}>
              {ts.badgeLabel}
            </span>
          </div>
          <p className="text-sm text-text-primary leading-relaxed mb-3">{insight.content}</p>
          <div className="flex items-center gap-2">
            <button
              onClick={handleAction}
              disabled={acting}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                acting
                  ? 'bg-neon-purple/20 text-neon-purple animate-pulse'
                  : 'bg-neon-purple/15 text-neon-purple hover:bg-neon-purple/25'
              }`}
            >
              {acting ? (
                <>
                  <div className="w-3 h-3 border-2 border-neon-purple/30 border-t-neon-purple rounded-full animate-spin" />
                  Ejecutando...
                </>
              ) : (
                <>
                  <Send size={11} />
                  {insight.action}
                </>
              )}
            </button>
            <button
              onClick={handleCopy}
              className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-3 transition-all"
            >
              {copied ? <Check size={12} className="text-neon-green" /> : <Copy size={12} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function AICopilot({ insights }) {
  const [dismissed, setDismissed] = useState([])
  const visibleInsights = insights.filter(i => !dismissed.includes(i.id))

  return (
    <div className="bg-surface border border-border rounded-2xl p-6 h-full flex flex-col">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-neon-purple to-neon-pink flex items-center justify-center">
            <Sparkles size={16} className="text-white" />
          </div>
          <div>
            <h3 className="text-base font-bold text-text-primary">Copilot de Operaciones</h3>
            <p className="text-xs text-text-muted">Insights basados en rendimiento real</p>
          </div>
        </div>
        <span className="px-2 py-0.5 rounded-full bg-neon-purple/15 text-neon-purple text-[10px] font-bold uppercase tracking-wider">
          IA
        </span>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto">
        {visibleInsights.length > 0 ? (
          visibleInsights.map((insight) => (
            <InsightCard
              key={insight.id}
              insight={insight}
              onAction={() => setDismissed(prev => [...prev, insight.id])}
            />
          ))
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-text-muted">
            <Sparkles size={24} className="mb-2 opacity-50" />
            <p className="text-sm">Todos los insights procesados</p>
          </div>
        )}
      </div>
    </div>
  )
}
