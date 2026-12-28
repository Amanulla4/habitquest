import { addDays, getDateKey, getWeekStartKey } from './date'
import { isScheduledOn } from './quests'


const STATS_DAYS = 30
const MIN_CHANCES = 3


/*
=========================================
MONTH CALENDAR

Blank cells first, so the month starts
under the right weekday (Monday first).
=========================================
*/

export function getMonthDays(year, month, game, now = new Date()) {
  const counts = {}

  for (const entry of game.history) {
    counts[entry.date] = (counts[entry.date] ?? 0) + 1
  }

  const today = getDateKey(now)
  const blanks = (new Date(year, month, 1).getDay() + 6) % 7
  const length = new Date(year, month + 1, 0).getDate()

  return [
    ...Array.from({ length: blanks }, () => null),
    ...Array.from({ length }, (_, index) => {
      const key = getDateKey(new Date(year, month, index + 1))

      return {
        key,
        day: index + 1,
        count: counts[key] ?? 0,
        frozen: game.frozenDays.includes(key),
        isToday: key === today,
        isFuture: key > today,
      }
    }),
  ]
}


/*
=========================================
HABIT SCORES, LAST 30 DAYS

Finished days out of scheduled days, best
first. Today only counts once it is done,
and quests with too few days are left out.
=========================================
*/

export function getHabitScores(game, now = new Date()) {
  const today = getDateKey(now)
  const oldest = addDays(today, 1 - STATS_DAYS)

  const firstPlayed = game.history.reduce(
    (first, entry) =>
      entry.date && entry.date < first ? entry.date : first,
    today
  )

  return game.quests
    .map((quest) => {
      const isWeekly = quest.frequency === 'Weekly'

      const start = quest.createdAt
        ? getDateKey(new Date(quest.createdAt))
        : firstPlayed

      const done = new Set(
        game.history
          .filter(
            (entry) =>
              entry.questId === quest.id && entry.date >= oldest
          )
          .map((entry) =>
            isWeekly ? getWeekStartKey(entry.date) : entry.date
          )
      )

      const chances = new Set(done)

      for (
        let day = start > oldest ? start : oldest;
        day < today;
        day = addDays(day, 1)
      ) {
        if (isWeekly) {
          const week = getWeekStartKey(day)

          if (week !== getWeekStartKey(today)) {
            chances.add(week)
          }
        } else if (
          isScheduledOn(quest, new Date(day + 'T12:00:00'))
        ) {
          chances.add(day)
        }
      }

      return {
        quest,
        done: done.size,
        chances: chances.size,
        percent: Math.round((done.size / chances.size) * 100) || 0,
      }
    })
    .filter((score) => score.chances >= MIN_CHANCES)
    .sort((a, b) => b.percent - a.percent || b.done - a.done)
}
