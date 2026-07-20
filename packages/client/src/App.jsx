import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom'
import { LayoutDashboard, FileText, Users, FolderOpen, Calendar } from 'lucide-react'
import DashboardPage from './pages/DashboardPage'
import PostsPage from './pages/PostsPage'
import AccountsPage from './pages/AccountsPage'
import VideoLibraryPage from './pages/VideoLibraryPage'
import CalendarPage from './pages/CalendarPage'

function Sidebar() {
  const links = [
    { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/posts', icon: FileText, label: 'Posts' },
    { to: '/calendar', icon: Calendar, label: 'Calendario' },
    { to: '/accounts', icon: Users, label: 'Cuentas' },
    { to: '/library', icon: FolderOpen, label: 'Biblioteca' },
  ]

  return (
    <aside className="fixed left-0 top-0 h-full w-[220px] bg-surface border-r border-border z-50 flex flex-col">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-border">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-neon-purple to-neon-cyan flex items-center justify-center">
            <span className="text-white font-bold text-sm">SA</span>
          </div>
          <span className="font-bold text-text-primary text-lg tracking-tight">SocialAuto</span>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {links.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-neon-purple/15 text-neon-purple'
                  : 'text-text-secondary hover:text-text-primary hover:bg-surface-2'
              }`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-5 py-4 border-t border-border">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-neon-purple to-neon-pink flex items-center justify-center">
            <span className="text-white text-xs font-bold">KR</span>
          </div>
          <div>
            <p className="text-xs font-semibold text-text-primary leading-none">Kito</p>
            <p className="text-[10px] text-text-muted mt-0.5">Solopreneur</p>
          </div>
        </div>
      </div>
    </aside>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-onyx">
        <Sidebar />
        <main className="ml-[220px] p-8">
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/posts" element={<PostsPage />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/accounts" element={<AccountsPage />} />
            <Route path="/library" element={<VideoLibraryPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}
