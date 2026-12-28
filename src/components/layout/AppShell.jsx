import { NavLink } from 'react-router-dom'

import './AppShell.css'

import Notices from './Notices'

import { useGame } from '../../context/GameContext'
import { getAvatarIcon } from '../../utils/shop'
import { getLevelTitle } from '../../utils/xp'

const navigation = [
  { icon: '🏠', label: 'Home', path: '/' },
  { icon: '⚔️', label: 'Quests', path: '/quests' },
  { icon: '🎯', label: 'Campaigns', path: '/campaigns' },
  { icon: '🛍️', label: 'Shop', path: '/shop' },
  { icon: '🗺️', label: 'Journey', path: '/journey' },
  { icon: '🧙', label: 'Character', path: '/character' },
]

/* On phones these are icons at the top. */

const sidebarOnly = [
  { icon: '👥', label: 'Friends', path: '/friends' },
  { icon: '☁️', label: 'Account', path: '/account' },
]

function AppShell({ children }) {
  const { game, t } = useGame()
  const { playerName, level, gold } = game

  return (
    <div className="app-shell">
      <Notices />

      {/* Desktop Sidebar */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">⚔️</div>

          <div>
            <h1>HabitQuest</h1>
            <span>{t('Level up your life')}</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {[...navigation, ...sidebarOnly].map((item) => (
            <NavLink
              key={item.label}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                'nav-item' + (isActive ? ' active' : '')
              }
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{t(item.label)}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="player-mini">
            <div className="avatar">{getAvatarIcon(game)}</div>

            <div className="player-info">
              <strong>{playerName}</strong>
              <span>
                {t('Level {n}', { n: level })} •{' '}
                {t(getLevelTitle(level))}
              </span>
            </div>

            <NavLink
              to="/settings"
              className="settings-button"
              aria-label={t('Settings')}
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
            <NavLink
              to="/shop"
              className="currency"
              aria-label={t('Shop, you have {n} gold', { n: gold })}
            >
              <span>🪙</span>
              <strong>{gold}</strong>
            </NavLink>

            <NavLink
              to="/friends"
              className="icon-button"
              aria-label={t('Friends')}
            >
              👥
            </NavLink>

            <NavLink
              to="/settings"
              className="icon-button"
              aria-label={t('Settings')}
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
            <small>{t(item.label)}</small>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

export default AppShell
