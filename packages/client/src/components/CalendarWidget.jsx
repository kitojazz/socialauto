import { useState, useEffect } from 'react'
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Zap, Globe, Video, Camera, Music } from 'lucide-react'
import { Calendar as BigCalendar, dateFnsLocalizer } from 'react-big-calendar'
import { format, parse, startOfWeek, addMonths, subMonths } from 'date-fns'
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

export default function CalendarWidget() {
  const [events, setEvents] = useState([])
  const [currentDate, setCurrentDate] = useState(new Date())
  const [loading, setLoading] = useState(true)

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

  const monthName = format(currentDate, 'MMMM yyyy', { locale: es })

  // Count by platform
  const ytCount = events.filter(e => e.platform === 'youtube' || e.source?.includes('youtube')).length
  const igCount = events.filter(e => e.platform === 'instagram' || e.source?.includes('instagram')).length
  const ttCount = events.filter(e => e.platform === 'tiktok' || e.source?.includes('tiktok')).length
  const saCount = events.filter(e => e.source === 'socialauto').length

  return (
    <div className="bg-surface border border-border rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-neon-purple to-neon-cyan flex items-center justify-center">
            <CalendarIcon size={16} className="text-white" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-text-primary">Calendario</h3>
            <p className="text-[10px] text-text-muted capitalize">{monthName}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {/* Platform badges */}
          <div className="flex items-center gap-1.5 text-[10px]">
            {ytCount > 0 && (
              <span className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-red-500/15 text-red-400 font-bold">
                <Video size={8} /> {ytCount}
              </span>
            )}
            {igCount > 0 && (
              <span className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-pink-500/15 text-pink-400 font-bold">
                <Camera size={8} /> {igCount}
              </span>
            )}
            {ttCount > 0 && (
              <span className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-400 font-bold">
                <Music size={8} /> {ttCount}
              </span>
            )}
            {saCount > 0 && (
              <span className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-neon-purple/15 text-neon-purple font-bold">
                <Zap size={8} /> {saCount} SA
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentDate(d => subMonths(d, 1))}
              className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-2 transition-all"
            >
              <ChevronLeft size={14} />
            </button>
            <button
              onClick={() => setCurrentDate(new Date())}
              className="px-2 py-1 rounded-lg text-[10px] font-semibold text-neon-purple hover:bg-neon-purple-dim transition-all"
            >
              Hoy
            </button>
            <button
              onClick={() => setCurrentDate(d => addMonths(d, 1))}
              className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-2 transition-all"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Calendar */}
      <div className="rbc-calendar p-0 border-0 rounded-none">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-6 h-6 border-2 border-neon-purple/30 border-t-neon-purple rounded-full animate-spin" />
          </div>
        ) : (
          <BigCalendar
            localizer={localizer}
            events={events}
            date={currentDate}
            onNavigate={() => {}}
            view="month"
            views={['month']}
            toolbar={false}
            style={{ height: 320 }}
            culture="es"
            dayLayoutAlgorithm="no-overlap"
          />
        )}
      </div>
    </div>
  )
}
