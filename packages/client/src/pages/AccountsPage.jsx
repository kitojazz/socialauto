import { useState, useEffect } from 'react'
import { Video, Camera, Music } from 'lucide-react'
import AccountCard from '../components/AccountCard'
import { fetchAccounts } from '../api'

const API_BASE = '/api/v1'

const tabs = [
  { id: 'all', label: 'Todas', icon: null },
  { id: 'youtube', label: 'YouTube', icon: Video },
  { id: 'instagram', label: 'Instagram', icon: Camera },
  { id: 'tiktok', label: 'TikTok', icon: Music },
]

export default function AccountsPage() {
  const [accounts, setAccounts] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('all')
  const [toast, setToast] = useState(null)

  useEffect(() => { loadAccounts() }, [])

  // Detect OAuth redirect success/error
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const oauthSuccess = params.get('oauth_success')
    const oauthError = params.get('oauth_error')

    if (oauthSuccess) {
      const names = { youtube: 'YouTube', instagram: 'Instagram', tiktok: 'TikTok' }
      setToast({ type: 'success', message: `${names[oauthSuccess] || oauthSuccess} conectado correctamente` })
      // Clean URL
      window.history.replaceState({}, '', '/accounts')
    } else if (oauthError) {
      setToast({ type: 'error', message: oauthError })
      window.history.replaceState({}, '', '/accounts')
    }

    // Auto-hide toast
    if (oauthSuccess || oauthError) {
      setTimeout(() => setToast(null), 5000)
    }
  }, [])

  const loadAccounts = async () => {
    try {
      setLoading(true)
      const data = await fetchAccounts()
      setAccounts(data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleDisconnect = async (platformData) => {
    if (!confirm(`¿Desconectar ${platformData.platform} (${platformData.account?.username})?`)) return
    try {
      await fetch(`${API_BASE}/accounts/${platformData.account.id}`, { method: 'DELETE' })
      loadAccounts()
    } catch (err) {
      console.error(err)
    }
  }

  const connectedCount = accounts.filter(a => a.connected).length
  const filteredAccounts = activeTab === 'all'
    ? accounts
    : accounts.filter(a => a.platform === activeTab)

  const getTabBadge = (tabId) => {
    if (tabId === 'all') return connectedCount
    const platform = accounts.find(a => a.platform === tabId)
    return platform?.connected ? 1 : 0
  }

  return (
    <div className="space-y-6">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-6 right-6 z-[200] flex items-center gap-3 px-5 py-3 rounded-xl border shadow-lg backdrop-blur-sm transition-all animate-slide-in ${
          toast.type === 'success'
            ? 'bg-neon-green/10 border-neon-green/30 text-neon-green'
            : 'bg-neon-red/10 border-neon-red/30 text-neon-red'
        }`}>
          <span className="text-sm font-semibold">{toast.message}</span>
          <button onClick={() => setToast(null)} className="ml-2 opacity-60 hover:opacity-100">&times;</button>
        </div>
      )}

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Cuentas</h1>
        <p className="text-sm text-text-muted mt-1">
          {connectedCount} de {accounts.length} redes conectadas
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 bg-surface border border-border rounded-xl p-1 w-fit">
        {tabs.map(tab => {
          const isActive = activeTab === tab.id
          const badge = getTabBadge(tab.id)
          const Icon = tab.icon

          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                isActive
                  ? 'bg-neon-purple/15 text-neon-purple shadow-sm'
                  : 'text-text-secondary hover:text-text-primary hover:bg-surface-2'
              }`}
            >
              {Icon && <Icon size={14} />}
              {tab.label}
              {badge > 0 && (
                <span className={`ml-1 px-1.5 py-0 rounded-full text-[10px] font-bold ${
                  isActive ? 'bg-neon-purple/25 text-neon-purple' : 'bg-surface-3 text-text-muted'
                }`}>
                  {badge}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-8 h-8 border-2 border-neon-purple/30 border-t-neon-purple rounded-full animate-spin" />
        </div>
      ) : (
        <>
          {activeTab === 'all' ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {accounts.map(platformData => (
                <AccountCard
                  key={platformData.platform}
                  platformData={platformData}
                  variant="compact"
                  onDisconnect={handleDisconnect}
                />
              ))}
            </div>
          ) : (
            <div className="max-w-xl">
              {filteredAccounts.length > 0 ? (
                filteredAccounts.map(platformData => (
                  <AccountCard
                    key={platformData.platform}
                    platformData={platformData}
                    variant="wide"
                    onDisconnect={handleDisconnect}
                  />
                ))
              ) : (
                <div className="bg-surface border border-border rounded-2xl p-12 text-center">
                  <p className="text-text-muted text-sm">Plataforma no encontrada</p>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Info */}
      <div className="bg-surface border border-border rounded-2xl p-6">
        <h3 className="text-sm font-bold text-text-primary mb-3">ℹ️ Información</h3>
        <div className="space-y-2 text-xs text-text-secondary">
          <p>• <strong>YouTube</strong>: OAuth con Google. Token dura 1 hora pero se renueva automáticamente con el refresh token.</p>
          <p>• <strong>Instagram</strong>: Requiere una Facebook Page vinculada a tu cuenta de Instagram Business.</p>
          <p>• <strong>TikTok</strong>: La publicación automática requiere aprobación (Content Posting Audit, 2-6 semanas).</p>
        </div>
      </div>
    </div>
  )
}
