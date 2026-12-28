import { useState } from 'react'

import { WEEKDAYS } from '../habits/questText'
import { useGame } from '../../context/GameContext'
import { getLocale } from '../../i18n/translate'
import { getMonthDays } from '../../utils/stats'


/* 0 to 4: how strong the colour of a day is. */

const getStrength = (count) => Math.min(4, count)


function MonthCalendar() {
  const { game, t } = useGame()
  const now = new Date()

  /* 0 is this month, -1 the one before. */

  const [offset, setOffset] = useState(0)

  const month = new Date(
    now.getFullYear(), now.getMonth() + offset, 1
  )

  const days = getMonthDays(
    month.getFullYear(), month.getMonth(), game, now
  )

  const activeDays = days.filter((day) => day?.count > 0).length

  const monthName = month.toLocaleDateString(
    getLocale(game.language),
    { month: 'long', year: 'numeric' }
  )


  return (
    <section className="activity-card">
      <div className="calendar-header">
        <button
          type="button"
          onClick={() => setOffset(offset - 1)}
          aria-label={t('Previous month')}
        >
          ‹
        </button>

        <div>
          <h2>{monthName}</h2>
          <span>
            {t(
              activeDays === 1
                ? '{n} active day'
                : '{n} active days',
              { n: activeDays }
            )}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setOffset(offset + 1)}
          disabled={offset === 0}
          aria-label={t('Next month')}
        >
          ›
        </button>
      </div>

      <div className="calendar-grid">
        {WEEKDAYS.map((day) => (
          <small key={day.id}>{t(day.label)}</small>
        ))}

        {days.map((day, index) =>
          day ? (
            <div
              key={day.key}
              className={
                'calendar-day strength-' +
                getStrength(day.count) +
                (day.isToday ? ' today' : '') +
                (day.isFuture ? ' future' : '')
              }
              title={t('{n} quests', { n: day.count })}
            >
              {day.frozen && day.count === 0 ? '❄️' : day.day}
            </div>
          ) : (
            <div key={'blank-' + index} />
          )
        )}
      </div>

      <div className="activity-legend">
        <span>{t('Less activity')}</span>

        <div className="calendar-legend">
          {[0, 1, 2, 3, 4].map((strength) => (
            <i
              key={strength}
              className={'calendar-day strength-' + strength}
            />
          ))}
        </div>

        <span>{t('More activity')}</span>
      </div>
    </section>
  )
}


export default MonthCalendar
