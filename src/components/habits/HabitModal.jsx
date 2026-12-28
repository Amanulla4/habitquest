import { useState } from 'react'

import './HabitModal.css'

import { WEEKDAYS } from './questText'
import { useT } from '../../context/GameContext'
import { useEscapeKey } from '../../hooks/useEscapeKey'
import { MAX_COUNT, MAX_MINUTES } from '../../utils/quests'


const categories = [
  'Health',
  'Fitness',
  'Learning',
  'Work',
  'Personal',
  'Finance',
  'Social',
  'Other',
]

const difficulties = {
  Easy: { xp: 10, gold: 5 },
  Medium: { xp: 25, gold: 15 },
  Hard: { xp: 50, gold: 25 },
  Epic: { xp: 100, gold: 50 },
}

const frequencies = [
  { id: 'Daily', label: 'Daily' },
  { id: 'Weekdays', label: 'Weekdays' },
  { id: 'Weekends', label: 'Weekends' },
  { id: 'Weekly', label: 'Weekly' },
  { id: 'Custom', label: 'Choose days' },
]

const goals = [
  { id: 'check', icon: '✓', label: 'Once', target: 1 },
  { id: 'count', icon: '🔢', label: 'Count', target: 8 },
  { id: 'timer', icon: '⏱️', label: 'Timer', target: 30 },
]

const maxTarget = { check: 1, count: MAX_COUNT, timer: MAX_MINUTES }
const minTarget = { check: 1, count: 2, timer: 1 }

const icons = [
  '🎯', '🏃', '💪', '📚', '💻', '🧘',
  '💧', '🥗', '💰', '🧠', '🎨', '🎮',
]


function HabitModal({
  onClose,
  onCreate,
  onUpdate,
  editingHabit = null,
}) {
  const t = useT()

  useEscapeKey(onClose)

  const [title, setTitle] = useState(editingHabit?.title ?? '')

  const [description, setDescription] = useState(
    editingHabit?.subtitle ?? ''
  )

  const [icon, setIcon] = useState(editingHabit?.icon ?? '🎯')

  const [category, setCategory] = useState(
    editingHabit?.category ?? 'Personal'
  )

  const [difficulty, setDifficulty] = useState(
    difficulties[editingHabit?.difficulty]
      ? editingHabit.difficulty
      : 'Medium'
  )

  const [frequency, setFrequency] = useState(
    editingHabit?.frequency || 'Daily'
  )

  const [days, setDays] = useState(editingHabit?.days ?? [])

  const [goalType, setGoalType] = useState(
    editingHabit?.goalType ?? 'check'
  )

  const [target, setTarget] = useState(
    String(editingHabit?.target ?? 1)
  )

  const [error, setError] = useState('')

  const reward = difficulties[difficulty]


  const toggleDay = (id) => {
    setError('')
    setDays((current) =>
      current.includes(id)
        ? current.filter((day) => day !== id)
        : [...current, id]
    )
  }


  const handleSubmit = (event) => {
    event.preventDefault()

    const cleanTitle = title.trim()
    const amount = Number(target)

    if (!cleanTitle) {
      setError(t('Give your quest a name first.'))
      return
    }

    if (cleanTitle.length < 2) {
      setError(t('Quest name is too short.'))
      return
    }

    if (frequency === 'Custom' && days.length === 0) {
      setError(t('Choose at least one day.'))
      return
    }

    if (
      !Number.isInteger(amount) ||
      amount < minTarget[goalType] ||
      amount > maxTarget[goalType]
    ) {
      setError(
        t('Choose a goal between {min} and {max}.', {
          min: minTarget[goalType],
          max: maxTarget[goalType],
        })
      )
      return
    }

    const values = {
      icon,
      title: cleanTitle,
      subtitle: description.trim() || 'Complete this habit',
      category,
      difficulty,
      frequency,
      days: frequency === 'Custom' ? days : [],
      goalType,
      target: amount,
      xp: reward.xp,
      gold: reward.gold,
      isDaily: frequency === 'Daily',
    }

    if (editingHabit) {
      onUpdate({ ...editingHabit, ...values })
    } else {
      onCreate({
        ...values,
        id: Date.now(),
        completed: false,
        createdAt: new Date().toISOString(),
      })
    }

    onClose()
  }


  return (
    <div
      className="habit-modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <div
        className="habit-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="habit-modal-title"
      >

        <div className="habit-modal-header">
          <div>
            <span className="eyebrow">
              {t(editingHabit ? 'EDIT QUEST' : 'NEW QUEST')}
            </span>

            <h2 id="habit-modal-title">
              {t(editingHabit ? 'Edit Habit' : 'Create a Habit')}
            </h2>

            <p>
              {t(
                editingHabit
                  ? 'Upgrade your quest settings.'
                  : 'Turn a real-world habit into an adventure.'
              )}
            </p>
          </div>

          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label={t('Close')}
          >
            ×
          </button>
        </div>


        <form onSubmit={handleSubmit} noValidate>

          <div className="form-group">
            <label htmlFor="habit-title">{t('Quest Name')}</label>

            <input
              id="habit-title"
              type="text"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value)
                setError('')
              }}
              placeholder={t('e.g. Read 20 pages')}
              maxLength={60}
              autoFocus
            />
          </div>


          <div className="form-group">
            <label htmlFor="habit-description">
              {t('Description')}
            </label>

            <input
              id="habit-description"
              type="text"
              value={description}
              onChange={(event) =>
                setDescription(event.target.value)
              }
              placeholder={t('e.g. Read before going to bed')}
              maxLength={100}
            />
          </div>


          <div className="form-group">
            <span className="form-label">{t('How to finish it')}</span>

            <div className="goal-picker">
              {goals.map((goal) => (
                <button
                  key={goal.id}
                  type="button"
                  className={
                    'difficulty-option' +
                    (goalType === goal.id ? ' selected' : '')
                  }
                  aria-pressed={goalType === goal.id}
                  onClick={() => {
                    setGoalType(goal.id)
                    setTarget(String(goal.target))
                    setError('')
                  }}
                >
                  <strong>
                    {goal.icon} {t(goal.label)}
                  </strong>
                </button>
              ))}
            </div>

            {goalType !== 'check' && (
              <div className="goal-target">
                <input
                  id="habit-target"
                  type="number"
                  inputMode="numeric"
                  min={minTarget[goalType]}
                  max={maxTarget[goalType]}
                  value={target}
                  onChange={(event) => {
                    setTarget(event.target.value)
                    setError('')
                  }}
                />

                <label htmlFor="habit-target">
                  {t(
                    goalType === 'count'
                      ? 'times, e.g. 8 glasses'
                      : 'minutes'
                  )}
                </label>
              </div>
            )}
          </div>


          <div className="form-group">
            <span className="form-label">{t('Choose Icon')}</span>

            <div className="icon-picker">
              {icons.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={
                    'icon-option' +
                    (icon === item ? ' selected' : '')
                  }
                  aria-pressed={icon === item}
                  onClick={() => setIcon(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>


          <div className="form-row">
            <div className="form-group">
              <label htmlFor="habit-category">
                {t('Category')}
              </label>

              <select
                id="habit-category"
                value={category}
                onChange={(event) =>
                  setCategory(event.target.value)
                }
              >
                {categories.map((item) => (
                  <option key={item} value={item}>
                    {t(item)}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="habit-frequency">
                {t('Frequency')}
              </label>

              <select
                id="habit-frequency"
                value={frequency}
                onChange={(event) => {
                  setFrequency(event.target.value)
                  setError('')
                }}
              >
                {frequencies.map((item) => (
                  <option key={item.id} value={item.id}>
                    {t(item.label)}
                  </option>
                ))}
              </select>
            </div>
          </div>


          {frequency === 'Custom' && (
            <div
              className="weekday-picker"
              role="group"
              aria-label={t('Choose days')}
            >
              {WEEKDAYS.map((day) => (
                <button
                  key={day.id}
                  type="button"
                  className={
                    'icon-option' +
                    (days.includes(day.id) ? ' selected' : '')
                  }
                  aria-pressed={days.includes(day.id)}
                  onClick={() => toggleDay(day.id)}
                >
                  {t(day.label)}
                </button>
              ))}
            </div>
          )}


          <div className="form-group">
            <span className="form-label">{t('Difficulty')}</span>

            <div className="difficulty-picker">
              {Object.entries(difficulties).map(
                ([name, values]) => (
                  <button
                    key={name}
                    type="button"
                    className={
                      'difficulty-option' +
                      (difficulty === name ? ' selected' : '')
                    }
                    aria-pressed={difficulty === name}
                    onClick={() => setDifficulty(name)}
                  >
                    <strong>{t(name)}</strong>
                    <span>+{values.xp} XP</span>
                    <small>+{values.gold} 🪙</small>
                  </button>
                )
              )}
            </div>
          </div>


          <div className="reward-preview">
            <div>
              <span>{t('QUEST REWARD')}</span>

              <strong>
                {icon} {title.trim() || t('Your Quest')}
              </strong>
            </div>

            <div className="reward-values">
              <b>+{reward.xp} XP</b>
              <b>+{reward.gold} 🪙</b>
            </div>
          </div>


          {error && (
            <p className="form-error" role="alert">
              ⚠️ {error}
            </p>
          )}


          <div className="habit-modal-actions">
            <button
              type="button"
              className="modal-secondary"
              onClick={onClose}
            >
              {t('Cancel')}
            </button>

            <button type="submit" className="modal-primary">
              {t(editingHabit ? '💾 Save Changes' : '⚔️ Create Quest')}
            </button>
          </div>

        </form>
      </div>
    </div>
  )
}


export default HabitModal
