import { useState } from 'react'
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend, Area, AreaChart, ComposedChart
} from 'recharts'
import { BarChart3, TrendingUp } from 'lucide-react'

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload) return null

  return (
    <div className="bg-surface-2 border border-border-light rounded-xl p-3 shadow-2xl">
      <p className="text-xs font-semibold text-text-primary mb-2">{label}</p>
      {payload.map((entry, i) => (
        <div key={i} className="flex items-center gap-2 text-xs">
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
          <span className="text-text-secondary">{entry.name}:</span>
          <span className="font-semibold text-text-primary">
            {entry.name === 'Tiempo (h)' ? `${entry.value}h` :
             entry.name === 'Engagement' ? `${entry.value}%` :
             entry.value.toLocaleString()}
          </span>
        </div>
      ))}
    </div>
  )
}

export default function EngagementChart({ data }) {
  const [chartType, setChartType] = useState('composed')

  return (
    <div className="bg-surface border border-border rounded-2xl p-6 h-full">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-base font-bold text-text-primary">Engagement vs Tiempo Invertido</h3>
          <p className="text-xs text-text-muted mt-0.5">Rendimiento por pieza de contenido</p>
        </div>
        <div className="flex items-center bg-surface-2 rounded-lg p-0.5 border border-border">
          <button
            onClick={() => setChartType('composed')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all ${
              chartType === 'composed'
                ? 'bg-neon-purple/15 text-neon-purple'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            <BarChart3 size={12} /> Mix
          </button>
          <button
            onClick={() => setChartType('line')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all ${
              chartType === 'line'
                ? 'bg-neon-purple/15 text-neon-purple'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            <TrendingUp size={12} /> Líneas
          </button>
        </div>
      </div>

      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          {chartType === 'composed' ? (
            <ComposedChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2a3a" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fill: '#55556a', fontSize: 11 }}
                axisLine={{ stroke: '#2a2a3a' }}
                tickLine={false}
              />
              <YAxis
                yAxisId="left"
                tick={{ fill: '#55556a', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                tick={{ fill: '#55556a', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                wrapperStyle={{ fontSize: 11, paddingTop: 8 }}
                iconType="circle"
                iconSize={8}
              />
              <Bar
                yAxisId="right"
                dataKey="tiempo"
                name="Tiempo (h)"
                fill="#3b82f6"
                radius={[6, 6, 0, 0]}
                barSize={24}
                opacity={0.7}
              />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="engagement"
                name="Engagement"
                stroke="#a855f7"
                strokeWidth={3}
                dot={{ r: 4, fill: '#a855f7', strokeWidth: 0 }}
                activeDot={{ r: 6, stroke: '#a855f7', strokeWidth: 2, fill: '#0a0a0f' }}
              />
            </ComposedChart>
          ) : (
            <AreaChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
              <defs>
                <linearGradient id="gradEngagement" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#a855f7" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#a855f7" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradViews" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#06b6d4" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#06b6d4" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2a3a" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: '#55556a', fontSize: 11 }} axisLine={{ stroke: '#2a2a3a' }} tickLine={false} />
              <YAxis tick={{ fill: '#55556a', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} iconType="circle" iconSize={8} />
              <Area type="monotone" dataKey="engagement" name="Engagement" stroke="#a855f7" fill="url(#gradEngagement)" strokeWidth={2} />
              <Area type="monotone" dataKey="views" name="Vistas" stroke="#06b6d4" fill="url(#gradViews)" strokeWidth={2} />
            </AreaChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  )
}
