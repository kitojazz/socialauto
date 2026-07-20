import { useState, useEffect } from 'react'
import {
  FolderOpen, Folder, Film, Search,
  HardDrive, FileVideo, RefreshCw, Plus, Check
} from 'lucide-react'
import FolderPicker from '../components/FolderPicker'
import CreatePostModal from '../components/CreatePostModal'
import { scanFolder, suggestedFolders } from '../api'

export default function VideoLibraryPage() {
  const [folderPath, setFolderPath] = useState('')
  const [scannedData, setScannedData] = useState(null)
  const [suggested, setSuggested] = useState([])
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedVideos, setSelectedVideos] = useState([])
  const [showPicker, setShowPicker] = useState(false)
  const [showCreatePost, setShowCreatePost] = useState(false)

  useEffect(() => { loadSuggested() }, [])

  const loadSuggested = async () => {
    try {
      const data = await suggestedFolders()
      setSuggested(data.suggested_folders || [])
    } catch (err) {
      console.error(err)
    }
  }

  const handleScan = async (path) => {
    const scanPath = path || folderPath
    if (!scanPath) return
    setLoading(true)
    setSearchTerm('')
    setSelectedVideos([])
    try {
      const data = await scanFolder(scanPath)
      setScannedData(data)
      setFolderPath(scanPath)
    } catch (err) {
      alert(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleFolderSelect = (path) => {
    setFolderPath(path)
    handleScan(path)
  }

  const toggleVideo = (video) => {
    setSelectedVideos(prev => {
      const exists = prev.find(v => v.path === video.path)
      if (exists) return prev.filter(v => v.path !== video.path)
      return [...prev, video]
    })
  }

  const filteredVideos = scannedData?.videos?.filter(v =>
    !searchTerm || v.name.toLowerCase().includes(searchTerm.toLowerCase())
  ) || []

  return (
    <div className="space-y-6">
      {/* FolderPicker Modal */}
      <FolderPicker
        isOpen={showPicker}
        onClose={() => setShowPicker(false)}
        onSelect={handleFolderSelect}
      />

      {/* CreatePostModal */}
      <CreatePostModal
        isOpen={showCreatePost}
        onClose={() => setShowCreatePost(false)}
        videos={selectedVideos}
        onCreated={() => { setSelectedVideos([]); setShowCreatePost(false) }}
      />

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Biblioteca de Videos</h1>
        <p className="text-sm text-text-muted mt-1">Elegí una carpeta y seleccioná los videos para programar</p>
      </div>

      {/* Folder Picker */}
      <div className="bg-surface border border-border rounded-2xl p-6">
        <h3 className="text-sm font-bold text-text-primary mb-3 flex items-center gap-2">
          <FolderOpen size={16} className="text-neon-purple" /> Seleccionar carpeta
        </h3>

        <div className="flex gap-2">
          <div className="flex-1 relative">
            <HardDrive size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              type="text"
              value={folderPath}
              onChange={e => setFolderPath(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleScan()}
              className="w-full bg-surface-2 border border-border rounded-xl pl-9 pr-4 py-2.5 text-sm text-text-primary focus:border-neon-purple focus:outline-none"
              placeholder="/Users/cristiansilva/Downloads"
            />
          </div>
          <button
            onClick={() => setShowPicker(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-surface-2 border border-border rounded-xl text-sm font-semibold text-text-secondary hover:text-text-primary hover:border-border-light transition-all"
          >
            <FolderOpen size={14} /> Examinar
          </button>
          <button
            onClick={() => handleScan()}
            disabled={loading || !folderPath}
            className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-neon-purple to-neon-cyan text-white rounded-xl text-sm font-semibold hover:shadow-lg disabled:opacity-50 transition-all"
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <RefreshCw size={14} />
            )}
            Escanear
          </button>
        </div>

        {/* Suggested Folders */}
        {suggested.length > 0 && !scannedData && (
          <div className="mt-4">
            <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider mb-2">Carpetas sugeridas</p>
            <div className="flex flex-wrap gap-2">
              {suggested.map(folder => (
                <button
                  key={folder.path}
                  onClick={() => handleFolderSelect(folder.path)}
                  className="flex items-center gap-2 px-3 py-1.5 bg-surface-2 border border-border rounded-lg text-xs text-text-secondary hover:text-text-primary hover:border-border-light transition-all"
                >
                  <Folder size={12} className="text-neon-yellow" />
                  <span className="max-w-[200px] truncate">{folder.path}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-neon-purple/10 text-neon-purple font-bold">{folder.video_count}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Results */}
      {scannedData && (
        <div className="space-y-4">
          {/* Stats bar */}
          <div className="flex items-center justify-between bg-surface border border-border rounded-2xl p-4">
            <div className="flex items-center gap-6 text-sm">
              <div className="flex items-center gap-2">
                <Film size={16} className="text-neon-purple" />
                <span className="font-semibold text-text-primary">{scannedData.total_videos}</span>
                <span className="text-text-muted">videos</span>
              </div>
              <div className="flex items-center gap-2">
                <HardDrive size={16} className="text-neon-cyan" />
                <span className="font-semibold text-text-primary">{scannedData.total_size_human}</span>
              </div>
              {selectedVideos.length > 0 && (
                <div className="flex items-center gap-2">
                  <Check size={16} className="text-neon-green" />
                  <span className="font-semibold text-neon-green">{selectedVideos.length}</span>
                  <span className="text-text-muted">seleccionados</span>
                </div>
              )}
            </div>

            {selectedVideos.length > 0 && (
              <button
                onClick={() => setShowCreatePost(true)}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-neon-purple to-neon-cyan text-white rounded-xl text-xs font-semibold hover:shadow-lg transition-all"
              >
                <Plus size={14} /> Crear post con seleccionados
              </button>
            )}
          </div>

          {/* Search */}
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full bg-surface border border-border rounded-xl pl-9 pr-4 py-2.5 text-sm text-text-primary focus:border-neon-purple focus:outline-none"
              placeholder="Filtrar videos..."
            />
          </div>

          {/* Video Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {filteredVideos.map(video => {
              const isSelected = selectedVideos.some(v => v.path === video.path)
              return (
                <div
                  key={video.path}
                  onClick={() => toggleVideo(video)}
                  className={`relative bg-surface border rounded-2xl p-4 cursor-pointer transition-all group ${
                    isSelected
                      ? 'border-neon-purple bg-neon-purple/5'
                      : 'border-border hover:border-border-light'
                  }`}
                >
                  <div className={`absolute top-3 right-3 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                    isSelected
                      ? 'bg-neon-purple border-neon-purple'
                      : 'border-border-light group-hover:border-neon-purple/50'
                  }`}>
                    {isSelected && <Check size={12} className="text-white" />}
                  </div>

                  <div className="w-full aspect-video bg-surface-2 rounded-xl flex items-center justify-center mb-3">
                    <FileVideo size={32} className="text-text-muted group-hover:text-neon-purple transition-colors" />
                  </div>

                  <h4 className="text-xs font-semibold text-text-primary truncate">{video.name}</h4>
                  <div className="flex items-center gap-2 mt-1 text-[10px] text-text-muted">
                    <span>{video.size_human}</span>
                    <span>•</span>
                    <span>{video.extension}</span>
                    <span>•</span>
                    <span>{new Date(video.modified_at).toLocaleDateString('es-AR')}</span>
                  </div>
                </div>
              )
            })}
          </div>

          {filteredVideos.length === 0 && (
            <div className="text-center py-12 text-text-muted">
              <Film size={24} className="mx-auto mb-2 opacity-50" />
              <p className="text-sm">No se encontraron videos{searchTerm ? ' con ese filtro' : ''}</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
