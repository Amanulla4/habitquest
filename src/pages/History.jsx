import { useMemo } from 'react'

import './History.css'

import HabitScores from '../components/history/HabitScores'
import MonthCalendar from '../components/history/MonthCalendar'

import { useGame } from '../context/GameContext'
import { getLocale } from '../i18n/translate'
import { getDateKey, getYesterdayKey } from '../utils/date'


const sum = (entries, key) =>
  entries.reduce((total, entry) => total + (entry[key] || 0), 0)


function groupByDate(history) {
  const groups = {}

  for (const entry of history) {
    const date = entry.date || 'unknown'

    groups[date] = [...(groups[date] ?? []), entry]
  }

  return Object.entries(groups).sort(([a], [b]) =>
    b.localeCompare(a)
  )
}


function History() {
  const { game, t } = useGame()
  const { history } = game

  const groupedHistory = useMemo(
    () => groupByDate(history),
    [history]
  )

  const formatDate = (dateKey) =>
    new Date(dateKey + 'T00:00:00').toLocaleDateString(
      getLocale(game.language),
      { weekday: 'long', month: 'short', day: 'numeric' }
    )

  const getDayName = (dateKey) => {
    if (dateKey === getDateKey()) {
      return t('TODAY')
    }

    return dateKey === getYesterdayKey() ? t('YESTERDAY') : null
  }

  const stats = [
    ['⚔️', history.length, 'Quests Completed'],
    ['⭐', sum(history, 'xp'), 'XP from Quests'],
    ['🪙', sum(history, 'gold'), 'Gold from Quests'],
  ]


  return (
    <div className="history-page">

      <div className="history-header">
        <div>
          <p className="eyebrow">{t('ADVENTURE LOG')}</p>
          <h1>{t('Journey')}</h1>
          <p className="history-subtitle">
            {t('Your month, your habits and every quest you finished.')}
          </p>
        </div>

        <div className="history-scroll-icon">📜</div>
      </div>


      <div className="history-stats">
        {stats.map(([icon, value, label]) => (
          <div key={label} className="history-stat">
            <div className="history-stat-icon">{icon}</div>

            <div>
              <strong>{value}</strong>
              <span>{t(label)}</span>
            </div>
          </div>
        ))}
      </div>


      <MonthCalendar />

      <HabitScores />


      {history.length === 0 && (
        <div className="history-empty">
          <div className="history-empty-icon">📜</div>
          <h2>{t('Your adventure log is empty')}</h2>
          <p>
            {t('Complete your first quest and it will be recorded here.')}
          </p>
        </div>
      )}


      <div className="history-timeline">
        {groupedHistory.map(([date, entries]) => (
          <section key={date} className="history-day">
            <div className="history-day-header">
              <div>
                {getDayName(date) && (
                  <span className="history-day-label">
                    {getDayName(date)}
                  </span>
                )}

                <strong>{formatDate(date)}</strong>
              </div>

              <div className="history-day-reward">
                <span>+{sum(entries, 'xp')} XP</span>
                <small>+{sum(entries, 'gold')} 🪙</small>
              </div>
            </div>

            <div className="history-day-list">
              {entries.map((entry) => (
                <article
                  key={entry.id || entry.questId + '-' + entry.date}
                  className="history-item"
                >
                  <div className="history-item-icon">
                    {entry.icon || '🎯'}
                  </div>

                  <div className="history-item-content">
                    <strong>
                      {t(entry.title || 'Completed Quest')}
                    </strong>

                    <div className="history-item-meta">
                      {entry.category && (
                        <span>{t(entry.category)}</span>
                      )}

                      {entry.difficulty && (
                        <span>{t(entry.difficulty)}</span>
                      )}
                    </div>
                  </div>

                  <div className="history-item-reward">
                    <strong>+{entry.xp || 0} XP</strong>
                    <span>+{entry.gold || 0} 🪙</span>
                  </div>

                  <div className="history-item-check">✓</div>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>

    </div>
  )
}


export default History
