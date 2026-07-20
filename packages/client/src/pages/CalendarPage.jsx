import { useState, useEffect } from 'react'
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Video, Camera, Music, Clock, CheckCircle2, Zap, Globe } from 'lucide-react'
import { Calendar as BigCalendar, dateFnsLocalizer } from 'react-big-calendar'
import { format, parse, startOfWeek, addMonths, subMonths, isSameDay } from 'date-fns'
import { es } from 'date-fns/locale'
import { fetchCalendar } from '../api'
import 'react-big-calendar/lib/css/react-big-calendar.css'

const locales = { es }
const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: () => startOfWeek(new Date(), { weekStartsOn: 1 }),
  getDay: (date) => date.getDay(),
  locales,
})

const platformIcons = { youtube: Video, instagram: Camera, tiktok: Music }
const platformColors = { youtube: 'text-red-400', instagram: 'text-pink-400', tiktok: 'text-white' }

const sourceConfig = {
  socialauto: { icon: Zap, color: 'text-neon-purple', bg: 'bg-neon-purple/15', label: 'SocialAuto' },
  youtube_manual: { icon: Globe, color: 'text-red-400', bg: 'bg-red-500/15', label: 'YouTube' },
  instagram_manual: { icon: Globe, color: 'text-pink-400', bg: 'bg-pink-500/15', label: 'Instagram' },
  manual: { icon: Globe, color: 'text-neon-cyan', bg: 'bg-neon-cyan/15', label: 'Manual' },
  youtube_api: { icon: Globe, color: 'text-red-400', bg: 'bg-red-500/15', label: 'YouTube' },
  instagram_api: { icon: Globe, color: 'text-pink-400', bg: 'bg-pink-500/15', label: 'Instagram' },
  tiktok_api: { icon: Globe, color: 'text-white', bg: 'bg-white/10', label: 'TikTok' },
}

const statusConfig = {
  scheduled: { icon: Clock, color: 'text-neon-purple', bg: 'bg-neon-purple/15', label: 'Programado' },
  publishing: { icon: Clock, color: 'text-neon-yellow', bg: 'bg-neon-yellow/15', label: 'Publicando' },
  published: { icon: CheckCircle2, color: 'text-neon-green', bg: 'bg-neon-green-dim', label: 'Publicado' },
  failed: { icon: Clock, color: 'text-neon-red', bg: 'bg-neon-red/15', label: 'Fallido' },
  pending: { icon: Clock, color: 'text-neon-yellow', bg: 'bg-neon-yellow/15', label: 'Pendiente' },
  draft: { icon: Clock, color: 'text-text-muted', bg: 'bg-surface-2', label: 'Borrador' },
}

export default function CalendarPage() {
  const [events, setEvents] = useState([])
  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  useEffect(() => { loadEvents() }, [currentDate])

  const loadEvents = async () => {
    try {
      setLoading(true)
      const start = format(new Date(currentDate.getFullYear(), currentDate.getMonth(), 1), 'yyyy-MM-dd')
      const end = format(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0), 'yyyy-MM-dd')
      const data = await fetchCalendar(start, end)
      setEvents(data.events.map(e => ({
        ...e,
        start: new Date(e.start),
        end: new Date(e.end),
      })))
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const filteredEvents = filter === 'all'
    ? events
    : events.filter(e => {
        if (filter === 'socialauto') return e.source === 'socialauto'
        if (filter === 'youtube') return e.platform === 'youtube' || e.source === 'youtube_manual' || e.source === 'youtube_api'
        if (filter === 'instagram') return e.platform === 'instagram' || e.source === 'instagram_manual' || e.source === 'instagram_api'
        if (filter === 'tiktok') return e.platform === 'tiktok' || e.source === 'tiktok_api'
        if (filter === 'draft') return e.status === 'draft' || e.type === 'draft'
        if (filter === 'scheduled') return e.status === 'scheduled' || e.type === 'scheduled'
        if (filter === 'published') return e.status === 'published' || e.type === 'published' || e.type === 'api'
        return true
      })

  const selectedDayEvents = events.filter(e => isSameDay(e.start, selectedDate))

  const monthName = format(currentDate, 'MMMM yyyy', { locale: es })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Calendario</h1>
          <p className="text-sm text-text-muted mt-0.5 capitalize">{monthName}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setCurrentDate(d => subMonths(d, 1))}
            className="p-2 rounded-xl text-text-muted hover:text-text-primary hover:bg-surface-2 transition-all"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            onClick={() => { setCurrentDate(new Date()); setSelectedDate(new Date()) }}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-neon-purple bg-neon-purple/10 hover:bg-neon-purple/20 transition-all"
          >
            Hoy
          </button>
          <button
            onClick={() => setCurrentDate(d => addMonths(d, 1))}
            className="p-2 rounded-xl text-text-muted hover:text-text-primary hover:bg-surface-2 transition-all"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-1 bg-surface border border-border rounded-xl p-1 w-fit flex-wrap">
        {[
          { id: 'all', label: 'Todos' },
          { id: 'socialauto', label: 'SocialAuto' },
          { id: 'youtube', label: 'YouTube', icon: Video, iconColor: 'text-red-400' },
          { id: 'instagram', label: 'Instagram', icon: Camera, iconColor: 'text-pink-400' },
          { id: 'tiktok', label: 'TikTok', icon: Music, iconColor: 'text-cyan-400' },
          { id: 'draft', label: 'Borradores' },
          { id: 'scheduled', label: 'Programados' },
          { id: 'published', label: 'Publicados' },
        ].map(f => {
          const Icon = f.icon
          return (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-1.5 ${
                filter === f.id
                  ? 'bg-neon-purple/15 text-neon-purple shadow-sm'
                  : 'text-text-secondary hover:text-text-primary hover:bg-surface-2'
              }`}
            >
              {Icon && <Icon size={13} className={f.iconColor} />}
              {f.label}
            </button>
          )
        })}
      </div>

      {/* Split: Calendar + Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendar */}
        <div className="lg:col-span-2 bg-surface border border-border rounded-2xl overflow-hidden">
          <div className="rbc-calendar p-0 border-0 rounded-none">
            {loading ? (
              <div className="flex justify-center py-20">
                <div className="w-8 h-8 border-2 border-neon-purple/30 border-t-neon-purple rounded-full animate-spin" />
              </div>
            ) : (
              <BigCalendar
                localizer={localizer}
                events={filteredEvents}
                date={currentDate}
                onNavigate={(date) => setCurrentDate(date)}
                onSelectEvent={(event) => setSelectedDate(event.start)}
                view="month"
                views={['month']}
                toolbar={true}
                style={{ height: 520 }}
                culture="es"
                dayLayoutAlgorithm="no-overlap"
                eventPropGetter={(event) => ({
                  style: {
                    backgroundColor: event.color || '#a855f7',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    fontSize: '0.7rem',
                    padding: '2px 6px',
                  }
                })}
              />
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Day header */}
          <div className="bg-surface border border-border rounded-2xl p-5">
            <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider mb-1">Seleccionado</p>
            <p className="text-lg font-bold text-text-primary capitalize">
              {format(selectedDate, 'EEEE d', { locale: es })}
            </p>
            <p className="text-sm text-text-secondary capitalize">
              {format(selectedDate, 'MMMM yyyy', { locale: es })}
            </p>
          </div>

          {/* Events list */}
          <div className="bg-surface border border-border rounded-2xl p-5">
            <h3 className="text-sm font-bold text-text-primary mb-3">
              {selectedDayEvents.length > 0
                ? `${selectedDayEvents.length} contenido${selectedDayEvents.length !== 1 ? 's' : ''}`
                : 'Sin contenido'}
            </h3>

            {selectedDayEvents.length === 0 ? (
              <div className="text-center py-8">
                <CalendarIcon size={24} className="mx-auto mb-2 text-text-muted opacity-40" />
                <p className="text-xs text-text-muted">No hay contenido para este día</p>
              </div>
            ) : (
              <div className="space-y-2">
                {selectedDayEvents.map(event => {
                  const StatusIcon = statusConfig[event.status]?.icon || Clock
                  const statusStyle = statusConfig[event.status] || statusConfig.pending
                  const source = sourceConfig[event.source] || sourceConfig.manual
                  const SourceIcon = source.icon

                  return (
                    <div
                      key={event.id}
                      className="bg-surface-2 rounded-xl p-3 border border-border hover:border-border-light transition-all"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <p className="text-sm font-semibold text-text-primary leading-tight pr-2">{event.title}</p>
                        <span className={`flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold ${statusStyle.bg} ${statusStyle.color} shrink-0`}>
                          <StatusIcon size={8} /> {statusStyle.label}
                        </span>
                      </div>

                      <p className="text-[10px] text-text-muted mb-2">
                        {format(event.start, 'HH:mm', { locale: es })} — {format(event.end, 'HH:mm', { locale: es })}
                      </p>

                      <div className="flex items-center gap-2 flex-wrap">
                        {/* Source badge */}
                        <span className={`flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold ${source.bg} ${source.color}`}>
                          <SourceIcon size={8} /> {source.label}
                        </span>

                        {/* Platform badges */}
                        {event.platforms?.map((pp, i) => {
                          const Icon = platformIcons[pp.platform] || Video
                          const color = platformColors[pp.platform] || 'text-text-muted'
                          return (
                            <span key={i} className={`flex items-center gap-1 text-[10px] font-medium ${color}`}>
                              <Icon size={10} /> {pp.platform}
                            </span>
                          )
                        })}

                        {event.platform && (
                          (() => {
                            const Icon = platformIcons[event.platform] || Video
                            const color = platformColors[event.platform] || 'text-text-muted'
                            return (
                              <span className={`flex items-center gap-1 text-[10px] font-medium ${color}`}>
                                <Icon size={10} /> {event.platform}
                              </span>
                            )
                          })()
                        )}

                        {/* Views count for API videos */}
                        {event.views != null && (
                          <span className="text-[10px] text-text-muted">
                            {event.views.toLocaleString('es-AR')} vistas
                          </span>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Stats */}
          <div className="bg-surface border border-border rounded-2xl p-5">
            <h3 className="text-sm font-bold text-text-primary mb-3">Resumen del mes</h3>
            <div className="space-y-2">
              {['scheduled', 'published', 'draft'].map(status => {
                const count = events.filter(e => e.status === status || e.type === status).length
                const config = statusConfig[status]
                const Icon = config.icon
                return (
                  <div key={status} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-text-secondary">
                      <span className={`w-6 h-6 rounded-lg ${config.bg} flex items-center justify-center`}>
                        <Icon size={12} className={config.color} />
                      </span>
                      {config.label}
                    </span>
                    <span className="font-bold text-text-primary">{count}</span>
                  </div>
                )
              })}

              {/* Source breakdown — dynamic */}
              <div className="pt-2 mt-2 border-t border-border">
                <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider mb-2">Por plataforma</p>
                {[
                  { key: 'youtube', label: 'YouTube', icon: Video, color: 'text-red-400', bg: 'bg-red-500/15' },
                  { key: 'instagram', label: 'Instagram', icon: Camera, color: 'text-pink-400', bg: 'bg-pink-500/15' },
                  { key: 'tiktok', label: 'TikTok', icon: Music, color: 'text-cyan-400', bg: 'bg-cyan-500/15' },
                ].map(({ key, label, icon: Icon, color, bg }) => {
                  const count = events.filter(e =>
                    e.platform === key || e.source?.includes(key)
                  ).length
                  if (count === 0) return null
                  return (
                    <div key={key} className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 text-text-secondary">
                        <span className={`w-6 h-6 rounded-lg ${bg} flex items-center justify-center`}>
                          <Icon size={12} className={color} />
                        </span>
                        {label}
                      </span>
                      <span className="font-bold text-text-primary">{count}</span>
                    </div>
                  )
                })}

                {/* SocialAuto vs manual */}
                <div className="flex items-center justify-between text-xs mt-1">
                  <span className="flex items-center gap-2 text-text-secondary">
                    <span className="w-6 h-6 rounded-lg bg-neon-purple/15 flex items-center justify-center">
                      <Zap size={12} className="text-neon-purple" />
                    </span>
                    SocialAuto
                  </span>
                  <span className="font-bold text-text-primary">
                    {events.filter(e => e.source === 'socialauto').length}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
