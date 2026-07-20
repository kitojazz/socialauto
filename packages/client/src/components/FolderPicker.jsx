import { useState, useEffect } from 'react'
import { FolderOpen, Folder, ChevronRight, Home, ArrowUp, X, HardDrive, Film } from 'lucide-react'
import { browseFolder } from '../api'

export default function FolderPicker({ isOpen, onClose, onSelect }) {
  const [currentPath, setCurrentPath] = useState('')
  const [parentPath, setParentPath] = useState(null)
  const [folders, setFolders] = useState([])
  const [loading, setLoading] = useState(false)
  const [history, setHistory] = useState([])

  useEffect(() => {
    if (isOpen) {
      loadDir('')
    }
  }, [isOpen])

  const loadDir = async (path) => {
    setLoading(true)
    try {
      const data = await browseFolder(path || undefined)
      setCurrentPath(data.current)
      setParentPath(data.parent)
      setFolders(data.folders)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const navigateTo = (path) => {
    setHistory(prev => [...prev, currentPath])
    loadDir(path)
  }

  const goUp = () => {
    if (parentPath) {
      setHistory(prev => [...prev, currentPath])
      loadDir(parentPath)
    }
  }

  const goHome = () => {
    setHistory(prev => [...prev, currentPath])
    loadDir('')
  }

  const handleSelect = () => {
    onSelect(currentPath)
    onClose()
  }

  const pathParts = currentPath.split('/').filter(Boolean)

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-surface border border-border rounded-2xl w-full max-w-lg mx-4 shadow-2xl shadow-black/50 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-neon-purple to-neon-cyan flex items-center justify-center">
              <FolderOpen size={18} className="text-white" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-text-primary">Seleccionar carpeta</h3>
              <p className="text-[11px] text-text-muted">Navegá hasta la carpeta con tus videos</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-2 transition-all">
            <X size={18} />
          </button>
        </div>

        {/* Breadcrumb / Path bar */}
        <div className="px-5 py-3 border-b border-border bg-surface-2/50">
          <div className="flex items-center gap-1 text-xs">
            <button onClick={goHome} className="p-1 rounded hover:bg-surface-3 transition-all text-text-muted hover:text-text-primary">
              <Home size={12} />
            </button>
            {pathParts.map((part, i) => (
              <span key={i} className="flex items-center gap-1">
                <ChevronRight size={10} className="text-text-muted" />
                <span className={`px-1.5 py-0.5 rounded ${
                  i === pathParts.length - 1
                    ? 'bg-neon-purple/15 text-neon-purple font-semibold'
                    : 'text-text-secondary hover:bg-surface-3 cursor-pointer'
                }`}>
                  {part}
                </span>
              </span>
            ))}
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex items-center gap-2 px-5 py-2 border-b border-border">
          <button
            onClick={goUp}
            disabled={!parentPath}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-2 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
          >
            <ArrowUp size={12} /> Arriba
          </button>
          <div className="flex-1" />
          <span className="text-[10px] text-text-muted font-medium">
            {folders.length} carpetas
          </span>
        </div>

        {/* Folder list */}
        <div className="h-[320px] overflow-y-auto px-2 py-2">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="w-6 h-6 border-2 border-neon-purple/30 border-t-neon-purple rounded-full animate-spin" />
            </div>
          ) : folders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-text-muted">
              <Folder size={32} className="mb-2 opacity-40" />
              <p className="text-sm">Carpetas vacías</p>
              <p className="text-[11px] mt-1">Elegí esta carpeta o navega a otra</p>
            </div>
          ) : (
            <div className="space-y-0.5">
              {folders.map(folder => (
                <button
                  key={folder.path}
                  onClick={() => navigateTo(folder.path)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left hover:bg-surface-2 group transition-all"
                >
                  <Folder size={18} className="text-neon-yellow/70 group-hover:text-neon-yellow shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-text-primary truncate">{folder.name}</p>
                    <p className="text-[10px] text-text-muted truncate">{folder.path}</p>
                  </div>
                  {folder.video_count > 0 && (
                    <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-neon-green-dim text-neon-green text-[10px] font-bold shrink-0">
                      <Film size={9} />
                      {folder.video_count}
                    </span>
                  )}
                  <ChevronRight size={14} className="text-text-muted group-hover:text-text-secondary shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-4 border-t border-border bg-surface-2/30">
          <div className="flex items-center gap-2 text-xs text-text-muted">
            <HardDrive size={12} />
            <span className="font-mono truncate max-w-[280px]">{currentPath}</span>
          </div>
          <button
            onClick={handleSelect}
            className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-neon-purple to-neon-cyan text-white rounded-xl text-sm font-semibold hover:shadow-lg hover:shadow-neon-purple/20 transition-all"
          >
            <FolderOpen size={14} /> Seleccionar
          </button>
        </div>
      </div>
    </div>
  )
}
