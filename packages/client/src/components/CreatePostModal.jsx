import { useState } from 'react'
import { X, Film, Send, Calendar, Check, Loader2 } from 'lucide-react'
import { createPost, schedulePost } from '../api'

export default function CreatePostModal({ isOpen, onClose, videos, onCreated }) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [hashtags, setHashtags] = useState('')
  const [platforms, setPlatforms] = useState(['youtube'])
  const [scheduleMode, setScheduleMode] = useState(false)
  const [scheduledAt, setScheduledAt] = useState('')
  const [saving, setSaving] = useState(false)
  const [createdCount, setCreatedCount] = useState(0)

  if (!isOpen || !videos?.length) return null

  const suggestTitle = () => {
    if (videos.length === 1) {
      const name = videos[0].name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ')
      setTitle(name)
    } else {
      setTitle('')
    }
  }

  const handleCreate = async () => {
    if (!title.trim()) return
    setSaving(true)
    try {
      let count = 0
      for (const video of videos) {
        const result = await createPost({
          title: title.trim(),
          description: description.trim(),
          hashtags: hashtags.trim(),
          video_path: video.path,
          platforms,
        })
        if (scheduleMode && scheduledAt && result.id) {
          await schedulePost(result.id, scheduledAt)
        }
        count++
      }
      setCreatedCount(count)
      onCreated?.()
      setTimeout(() => {
        handleClose()
      }, 1500)
    } catch (err) {
      alert(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleClose = () => {
    setTitle('')
    setDescription('')
    setHashtags('')
    setPlatforms(['youtube'])
    setScheduleMode(false)
    setScheduledAt('')
    setCreatedCount(0)
    onClose()
  }

  const togglePlatform = (p) => {
    setPlatforms(prev => prev.includes(p) ? prev.filter(x => x !== p) : [...prev, p])
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={handleClose} />

      {/* Modal */}
      <div className="relative bg-surface border border-border rounded-2xl w-full max-w-lg mx-4 shadow-2xl shadow-black/50 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-neon-purple to-neon-cyan flex items-center justify-center">
              <Film size={18} className="text-white" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-text-primary">Crear Post</h3>
              <p className="text-[11px] text-text-muted">
                {videos.length} video{videos.length > 1 ? 's' : ''} seleccionado{videos.length > 1 ? 's' : ''}
              </p>
            </div>
          </div>
          <button onClick={handleClose} className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-2 transition-all">
            <X size={18} />
          </button>
        </div>

        {/* Created success */}
        {createdCount > 0 ? (
          <div className="px-5 py-12 text-center">
            <div className="w-12 h-12 rounded-full bg-neon-green-dim flex items-center justify-center mx-auto mb-3">
              <Check size={24} className="text-neon-green" />
            </div>
            <p className="text-sm font-semibold text-text-primary">
              {createdCount} post{createdCount > 1 ? 's' : ''} creado{createdCount > 1 ? 's' : ''}
            </p>
            <p className="text-xs text-text-muted mt-1">Los posts están en borrador, listos para publicar</p>
          </div>
        ) : (
          <>
            {/* Selected videos preview */}
            <div className="px-5 py-3 border-b border-border bg-surface-2/50">
              <div className="flex items-center gap-2 mb-2">
                <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider">Videos</p>
                <button
                  onClick={suggestTitle}
                  className="text-[10px] text-neon-purple hover:underline font-semibold"
                >
                  Sugerir título del nombre
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-16 overflow-y-auto">
                {videos.map((v, i) => (
                  <span key={i} className="inline-flex items-center gap-1 px-2 py-0.5 bg-neon-purple/10 text-neon-purple text-[10px] font-semibold rounded-full truncate max-w-[200px]">
                    <Film size={9} />
                    {v.name}
                  </span>
                ))}
              </div>
            </div>

            {/* Form */}
            <div className="px-5 py-4 space-y-3 max-h-[60vh] overflow-y-auto">
              {/* Title */}
              <div>
                <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider">Título *</label>
                <input
                  type="text"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  className="w-full mt-1 bg-surface-2 border border-border rounded-xl px-3 py-2 text-sm text-text-primary focus:border-neon-purple focus:outline-none"
                  placeholder="Mi próximo video..."
                />
              </div>

              {/* Description */}
              <div>
                <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider">Descripción</label>
                <textarea
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="w-full mt-1 bg-surface-2 border border-border rounded-xl px-3 py-2 text-sm text-text-primary focus:border-neon-purple focus:outline-none h-20 resize-none"
                  placeholder="Descripción del post..."
                />
              </div>

              {/* Hashtags */}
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

              {/* Platforms */}
              <div>
                <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider">Plataformas</label>
                <div className="flex gap-2 mt-1">
                  {[
                    { id: 'youtube', label: 'YouTube', color: 'text-red-400' },
                    { id: 'instagram', label: 'Instagram', color: 'text-pink-400' },
                    { id: 'tiktok', label: 'TikTok', color: 'text-cyan-400' },
                  ].map(p => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => togglePlatform(p.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                        platforms.includes(p.id)
                          ? 'bg-neon-purple/15 text-neon-purple border border-neon-purple/30'
                          : 'bg-surface-2 text-text-secondary border border-border hover:border-border-light'
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full ${platforms.includes(p.id) ? 'bg-neon-purple' : 'bg-text-muted'}`} />
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Schedule toggle */}
              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setScheduleMode(!scheduleMode)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    scheduleMode
                      ? 'bg-neon-yellow/15 text-neon-yellow border border-neon-yellow/30'
                      : 'bg-surface-2 text-text-secondary border border-border hover:border-border-light'
                  }`}
                >
                  <Calendar size={12} />
                  {scheduleMode ? 'Programar' : 'Programar después'}
                </button>
              </div>

              {scheduleMode && (
                <div>
                  <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider">Fecha y hora</label>
                  <input
                    type="datetime-local"
                    value={scheduledAt}
                    onChange={e => setScheduledAt(e.target.value)}
                    className="w-full mt-1 bg-surface-2 border border-border rounded-xl px-3 py-2 text-sm text-text-primary focus:border-neon-purple focus:outline-none"
                  />
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between px-5 py-4 border-t border-border bg-surface-2/30">
              <button
                onClick={handleClose}
                className="px-4 py-2 bg-surface-2 text-text-secondary rounded-xl text-sm font-semibold hover:text-text-primary transition-all"
              >
                Cancelar
              </button>
              <button
                onClick={handleCreate}
                disabled={saving || !title.trim()}
                className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-neon-purple to-neon-cyan text-white rounded-xl text-sm font-semibold hover:shadow-lg hover:shadow-neon-purple/20 disabled:opacity-50 transition-all"
              >
                {saving ? (
                  <><Loader2 size={14} className="animate-spin" /> Creando...</>
                ) : (
                  <><Send size={14} /> Crear{scheduleMode ? ' y Programar' : ''}</>
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
