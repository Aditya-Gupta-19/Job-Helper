import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuthContext } from '../../context/AuthContext'
import { useNotifications } from '../../hooks/useNotifications'
import { Zap, Bell, Settings, LogOut, Menu, X, User } from 'lucide-react'

const navLinks = [
  { to: '/home', label: 'Home' },
  { to: '/jobs', label: 'Jobs' },
  { to: '/recruiters', label: 'Recruiters' },
  { to: '/dashboard', label: 'Dashboard' },
]

export default function Navbar() {
  const { signOut } = useAuthContext()
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const { unreadCount } = useNotifications()

  return (
    <nav className="bg-white border-b border-border-subtle">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between h-16">
        <Link to="/home" className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-brand flex items-center justify-center">
            <Zap className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="text-lg font-bold text-brand-dark">Job Helper</span>
        </Link>

        <div className="hidden sm:flex items-center gap-1">
          {navLinks.map(l => (
            <Link
              key={l.to}
              to={l.to}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium transition ${
                pathname.startsWith(l.to)
                  ? 'bg-brand-light text-brand'
                  : 'text-text-secondary hover:text-brand-dark hover:bg-surface'
              }`}
            >
              {l.label}
            </Link>
          ))}
        </div>

        <div className="hidden sm:flex items-center gap-2">
          <Link
            to="/dashboard?tab=notifications"
            className="relative p-2 text-text-secondary hover:text-brand-dark hover:bg-surface rounded-lg transition"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 flex items-center justify-center min-w-[16px] h-4 px-1 text-[10px] font-bold text-white bg-error rounded-full">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </Link>
          <Link
            to="/profile"
            className="p-2 text-text-secondary hover:text-brand-dark hover:bg-surface rounded-lg transition"
            title="Profile"
          >
            <User className="w-5 h-5" />
          </Link>
          <Link
            to="/settings"
            className="p-2 text-text-secondary hover:text-brand-dark hover:bg-surface rounded-lg transition"
          >
            <Settings className="w-5 h-5" />
          </Link>
          <button
            onClick={signOut}
            className="p-2 text-text-tertiary hover:text-error hover:bg-error/5 rounded-lg transition cursor-pointer"
            title="Sign out"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>

        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className="sm:hidden p-2 text-text-secondary rounded-lg hover:bg-surface transition cursor-pointer"
          aria-label="Menu"
        >
          {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {menuOpen && (
        <div className="sm:hidden border-t border-border-subtle px-4 py-3 space-y-1 bg-white">
          {navLinks.map(l => (
            <Link
              key={l.to}
              to={l.to}
              onClick={() => setMenuOpen(false)}
              className={`block px-3 py-2.5 rounded-lg text-sm font-medium ${
                pathname.startsWith(l.to)
                  ? 'bg-brand-light text-brand'
                  : 'text-text-secondary hover:bg-surface'
              }`}
            >
              {l.label}
            </Link>
          ))}
          <Link
            to="/dashboard?tab=notifications"
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2 px-3 py-2.5 text-sm text-text-secondary hover:bg-surface rounded-lg"
          >
            Notifications
            {unreadCount > 0 && (
              <span className="text-[10px] font-bold text-white bg-error rounded-full px-1.5 py-0.5">{unreadCount}</span>
            )}
          </Link>
          <Link to="/profile" onClick={() => setMenuOpen(false)} className="block px-3 py-2.5 text-sm text-text-secondary hover:bg-surface rounded-lg">
            Profile
          </Link>
          <Link to="/settings" onClick={() => setMenuOpen(false)} className="block px-3 py-2.5 text-sm text-text-secondary hover:bg-surface rounded-lg">
            Settings
          </Link>
          <button onClick={signOut} className="block w-full text-left px-3 py-2.5 text-sm text-error hover:bg-error/5 rounded-lg cursor-pointer">
            Sign out
          </button>
        </div>
      )}
    </nav>
  )
}
