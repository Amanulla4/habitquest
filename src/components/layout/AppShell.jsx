import { NavLink } from 'react-router-dom'

import './AppShell.css'

import Notices from './Notices'

import { useGame } from '../../context/GameContext'
import { getLevelTitle } from '../../utils/xp'

const navigation = [
  { icon: '🏠', label: 'Home', path: '/' },
  { icon: '⚔️', label: 'Quests', path: '/quests' },
  { icon: '🎯', label: 'Campaigns', path: '/campaigns' },
  { icon: '🗺️', label: 'Journey', path: '/journey' },
  { icon: '🧙', label: 'Character', path: '/character' },
]

function AppShell({ children }) {
  const { playerName, level, gold } = useGame().game

  return (
    <div className="app-shell">
      <Notices />

      {/* Desktop Sidebar */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">⚔️</div>

          <div>
            <h1>HabitQuest</h1>
            <span>Level up your life</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {navigation.map((item) => (
            <NavLink
              key={item.label}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                'nav-item' + (isActive ? ' active' : '')
              }
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="player-mini">
            <div className="avatar">🧙</div>

            <div className="player-info">
              <strong>{playerName}</strong>
              <span>
                Level {level} • {getLevelTitle(level)}
              </span>
            </div>

            <NavLink
              to="/settings"
              className="settings-button"
              aria-label="Settings"
            >
              ⚙️
            </NavLink>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <header className="topbar">
          <div className="topbar-title">
            <span>HabitQuest</span>
          </div>

          <div className="topbar-actions">
            <div className="currency">
              <span>🪙</span>
              <strong>{gold}</strong>
            </div>

            <NavLink
              to="/settings"
              className="icon-button"
              aria-label="Settings"
            >
              ⚙️
            </NavLink>
          </div>
        </header>

        <div className="page-content">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-nav">
        {navigation.map((item) => (
          <NavLink
            key={item.label}
            to={item.path}
            end={item.path === '/'}
            className={({ isActive }) =>
              'mobile-nav-item' + (isActive ? ' active' : '')
            }
          >
            <span>{item.icon}</span>
            <small>{item.label}</small>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

export default AppShell
