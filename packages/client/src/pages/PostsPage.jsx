import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Plus, Trash2, Send, Clock, CheckCircle2, AlertCircle,
  Loader2, Calendar, ExternalLink, RefreshCw
} from 'lucide-react'
import { fetchPosts, deletePost, publishPost, schedulePost, createPost } from '../api'

const statusStyles = {
  published:  { icon: CheckCircle2, bg: 'bg-neon-green-dim', text: 'text-neon-green', label: 'Publicado' },
  scheduled:  { icon: Clock,       bg: 'bg-[rgba(234,179,8,0.1)]', text: 'text-neon-yellow', label: 'Programado' },
  publishing: { icon: Loader2,     bg: 'bg-[rgba(59,130,246,0.1)]', text: 'text-[#60a5fa]', label: 'Publicando' },
  draft:      { icon: AlertCircle, bg: 'bg-surface-3', text: 'text-text-muted', label: 'Borrador' },
  failed:     { icon: AlertCircle, bg: 'bg-[rgba(239,68,68,0.1)]', text: 'text-neon-red', label: 'Falló' },
}

const platformColors = {
  youtube:   'bg-[rgba(239,68,68,0.15)] text-red-400',
  instagram: 'bg-gradient-to-r from-purple-500/20 to-pink-500/20 text-pink-300',
  tiktok:    'bg-white/10 text-white',
}

export default function PostsPage() {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [filter, setFilter] = useState('all')
  const [scheduling, setScheduling] = useState(null)
  const [scheduleDate, setScheduleDate] = useState('')

  useEffect(() => { loadPosts() }, [])

  const loadPosts = async () => {
    try {
      setLoading(true)
      const data = await fetchPosts()
      setPosts(data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('¿Eliminar este post?')) return
    await deletePost(id)
    loadPosts()
  }

  const handlePublish = async (id) => {
    await publishPost(id)
    loadPosts()
  }

  const handleSchedule = async (id) => {
    if (!scheduleDate) return
    await schedulePost(id, scheduleDate)
    setScheduling(null)
    setScheduleDate('')
    loadPosts()
  }

  const filtered = filter === 'all' ? posts : posts.filter(p => p.status === filter)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Posts</h1>
          <p className="text-sm text-text-muted mt-1">Gestiona tu contenido programado y publicado</p>
        </div>
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-neon-purple to-neon-cyan text-white rounded-xl text-sm font-semibold hover:shadow-lg hover:shadow-neon-purple/20 transition-all"
        >
          <Plus size={16} /> Nuevo Post
        </button>
      </div>

      {/* Create Form */}
      {showCreate && <CreatePostForm onCreated={() => { setShowCreate(false); loadPosts() }} onCancel={() => setShowCreate(false)} />}

      {/* Filters */}
      <div className="flex items-center gap-1 bg-surface border border-border rounded-xl p-1 w-fit">
        {['all', 'draft', 'scheduled', 'publishing', 'published', 'failed'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              filter === f ? 'bg-neon-purple/15 text-neon-purple' : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            {f === 'all' ? 'Todos' : statusStyles[f]?.label || f}
          </button>
        ))}
      </div>

      {/* Posts List */}
      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-8 h-8 border-2 border-neon-purple/30 border-t-neon-purple rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-surface border border-border rounded-2xl p-16 text-center">
          <p className="text-text-muted">No hay posts {filter !== 'all' ? 'con este estado' : 'todavía'}</p>
          <button onClick={() => setShowCreate(true)} className="mt-3 text-sm text-neon-purple hover:underline">Crear uno</button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(post => {
            const status = statusStyles[post.status] || statusStyles.draft
            const StatusIcon = status.icon
            return (
              <div key={post.id} className="bg-surface border border-border rounded-2xl p-5 hover:border-border-light transition-all">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold ${status.bg} ${status.text}`}>
                        <StatusIcon size={10} className={post.status === 'publishing' ? 'animate-spin' : ''} />
                        {status.label}
                      </span>
                      {post.platforms?.map(p => (
                        <span key={p.id} className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${platformColors[p.platform]}`}>
                          {p.platform}
                        </span>
                      ))}
                    </div>
                    <h3 className="text-sm font-semibold text-text-primary mt-1">{post.title || 'Sin título'}</h3>
                    {post.description && <p className="text-xs text-text-muted mt-0.5 line-clamp-1">{post.description}</p>}
                    {post.hashtags && <p className="text-xs text-neon-purple mt-0.5">{post.hashtags}</p>}
                    <div className="flex items-center gap-3 mt-2 text-[10px] text-text-muted">
                      {post.video_path && <span>🎬 {post.video_path.split('/').pop()}</span>}
                      {post.scheduled_at && <span>📅 {new Date(post.scheduled_at).toLocaleString('es-UY')}</span>}
                      <span>🕐 {new Date(post.created_at).toLocaleDateString('es-UY')}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {post.status === 'draft' && (
                      <>
                        <button
                          onClick={() => handlePublish(post.id)}
                          className="p-2 rounded-lg text-neon-green hover:bg-neon-green-dim transition-all"
                          title="Publicar ahora"
                        >
                          <Send size={14} />
                        </button>
                        <button
                          onClick={() => setScheduling(scheduling === post.id ? null : post.id)}
                          className="p-2 rounded-lg text-neon-yellow hover:bg-[rgba(234,179,8,0.1)] transition-all"
                          title="Programar"
                        >
                          <Calendar size={14} />
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => handleDelete(post.id)}
                      className="p-2 rounded-lg text-text-muted hover:text-neon-red hover:bg-red-500/10 transition-all"
                      title="Eliminar"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Schedule inline form */}
                {scheduling === post.id && (
                  <div className="mt-3 pt-3 border-t border-border flex items-center gap-2">
                    <input
                      type="datetime-local"
                      value={scheduleDate}
                      onChange={e => setScheduleDate(e.target.value)}
                      className="bg-surface-2 border border-border rounded-lg px-3 py-1.5 text-xs text-text-primary"
                    />
                    <button
                      onClick={() => handleSchedule(post.id)}
                      disabled={!scheduleDate}
                      className="px-3 py-1.5 bg-neon-yellow/15 text-neon-yellow rounded-lg text-xs font-semibold hover:bg-neon-yellow/25 disabled:opacity-30 transition-all"
                    >
                      Confirmar
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function CreatePostForm({ onCreated, onCancel }) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [hashtags, setHashtags] = useState('')
  const [videoPath, setVideoPath] = useState('')
  const [platforms, setPlatforms] = useState(['youtube'])
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!title || !videoPath) return
    setSaving(true)
    try {
      await createPost({
        title,
        description,
        hashtags,
        video_path: videoPath,
        platforms,
      })
      onCreated()
    } catch (err) {
      alert(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-surface border border-border rounded-2xl p-6 space-y-4">
      <h3 className="text-sm font-bold text-text-primary">Crear Post</h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider">Título *</label>
          <input
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            className="w-full mt-1 bg-surface-2 border border-border rounded-xl px-3 py-2 text-sm text-text-primary focus:border-neon-purple focus:outline-none"
            placeholder="Mi próximo video..."
            required
          />
        </div>
        <div>
          <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider">Video Path *</label>
          <input
            type="text"
            value={videoPath}
            onChange={e => setVideoPath(e.target.value)}
            className="w-full mt-1 bg-surface-2 border border-border rounded-xl px-3 py-2 text-sm text-text-primary focus:border-neon-purple focus:outline-none"
            placeholder="/Users/.../video.mp4"
            required
          />
        </div>
      </div>

      <div>
        <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider">Descripción</label>
        <textarea
          value={description}
          onChange={e => setDescription(e.target.value)}
          className="w-full mt-1 bg-surface-2 border border-border rounded-xl px-3 py-2 text-sm text-text-primary focus:border-neon-purple focus:outline-none h-20 resize-none"
          placeholder="Descripción del post..."
        />
      </div>

      <div>
        <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider">Hashtags</label>
        <input
          type="text"
          value={hashtags}
          onChange={e => setHashtags(e.target.value)}
          className="w-full mt-1 bg-surface-2 border border-border rounded-xl px-3 py-2 text-sm text-text-primary focus:border-neon-purple focus:outline-none"
          placeholder="#standup #comedia #uruguay"
        />
      </div>

      <div>
        <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider">Plataformas</label>
        <div className="flex gap-2 mt-1">
          {['youtube', 'instagram', 'tiktok'].map(p => (
            <button
              key={p}
              type="button"
              onClick={() => setPlatforms(prev => prev.includes(p) ? prev.filter(x => x !== p) : [...prev, p])}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                platforms.includes(p)
                  ? 'bg-neon-purple/15 text-neon-purple border border-neon-purple/30'
                  : 'bg-surface-2 text-text-secondary border border-border hover:border-border-light'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-2 pt-2">
        <button
          type="submit"
          disabled={saving || !title || !videoPath}
          className="px-4 py-2 bg-gradient-to-r from-neon-purple to-neon-cyan text-white rounded-xl text-sm font-semibold hover:shadow-lg disabled:opacity-50 transition-all"
        >
          {saving ? 'Guardando...' : 'Crear Post'}
        </button>
        <button type="button" onClick={onCancel} className="px-4 py-2 bg-surface-2 text-text-secondary rounded-xl text-sm font-semibold hover:text-text-primary transition-all">
          Cancelar
        </button>
      </div>
    </form>
  )
}
