import { getTimerSeconds } from '../../utils/quests'


/* Monday first, with the numbers Date.getDay() uses. */

export const WEEKDAYS = [
  { id: 1, label: 'Mon' },
  { id: 2, label: 'Tue' },
  { id: 3, label: 'Wed' },
  { id: 4, label: 'Thu' },
  { id: 5, label: 'Fri' },
  { id: 6, label: 'Sat' },
  { id: 0, label: 'Sun' },
]


export function getFrequencyText(quest, t) {
  if (quest.frequency !== 'Custom') {
    return t(quest.frequency)
  }

  return WEEKDAYS.filter((day) => quest.days.includes(day.id))
    .map((day) => t(day.label))
    .join(' ')
}


function formatSeconds(seconds) {
  const whole = Math.ceil(seconds)

  return (
    Math.floor(whole / 60) +
    ':' +
    String(whole % 60).padStart(2, '0')
  )
}


/*
What the round button shows and says, and
how far a count or timer has come.
*/

export function getQuestAction(quest, now, t) {
  const vars = { title: quest.title }

  if (quest.completed) {
    return { symbol: '✓', label: t('Completed {title}', vars) }
  }

  if (quest.goalType === 'count') {
    return {
      symbol: '+1',
      label: t('Add 1 to {title}', vars),
      percent: (quest.progress / quest.target) * 100,
      status: quest.progress + ' / ' + quest.target,
    }
  }

  if (quest.goalType === 'timer') {
    const total = quest.target * 60
    const seconds = getTimerSeconds(quest, now)
    const isRunning = Boolean(quest.timerStartedAt)

    return {
      symbol: isRunning ? '⏸' : '▶',
      label: t(
        isRunning
          ? 'Pause timer for {title}'
          : 'Start timer for {title}',
        vars
      ),
      percent: (seconds / total) * 100,
      status: formatSeconds(total - seconds),
    }
  }

  return { symbol: '', label: t('Complete {title}', vars) }
}
