import { useEffect, useState } from 'react'

import '../habits/HabitModal.css'
import './CampaignModal.css'

import {
  MAX_CAMPAIGN_DAYS,
  MIN_CAMPAIGN_DAYS,
  getCampaignBonusXp,
} from '../../utils/campaigns'


const icons = [
  '🏰',
  '🐉',
  '🏔️',
  '🚀',
  '💪',
  '📚',
  '💻',
  '🧘',
  '🥗',
  '💰',
  '🎨',
  '🏆',
]

const dayPresets = [7, 14, 21, 30]


function CampaignModal({
  quests,
  campaign = null,
  onSave,
  onClose,
}) {
  const [title, setTitle] = useState(campaign?.title ?? '')

  const [description, setDescription] = useState(
    campaign?.description ?? ''
  )

  const [icon, setIcon] = useState(campaign?.icon ?? icons[0])

  const [targetDays, setTargetDays] = useState(
    String(campaign?.targetDays ?? 7)
  )

  const [questIds, setQuestIds] = useState(
    campaign?.questIds ?? []
  )

  const [error, setError] = useState('')

  const days = Number(targetDays)

  const minDays = Math.max(
    MIN_CAMPAIGN_DAYS,
    campaign?.completedDays.length ?? 0
  )

  const isValidDays =
    Number.isInteger(days) &&
    days >= minDays &&
    days <= MAX_CAMPAIGN_DAYS


  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () =>
      document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])


  const toggleQuest = (questId) => {
    setError('')

    setQuestIds((current) =>
      current.includes(questId)
        ? current.filter((id) => id !== questId)
        : [...current, questId]
    )
  }


  const handleSubmit = (event) => {
    event.preventDefault()

    const cleanTitle = title.trim()

    if (cleanTitle.length < 2) {
      setError('Give your campaign a name first.')
      return
    }

    if (!isValidDays) {
      setError(
        'Choose a goal between ' + minDays +
        ' and ' + MAX_CAMPAIGN_DAYS + ' days.'
      )
      return
    }

    if (questIds.length === 0) {
      setError('Link at least one quest.')
      return
    }

    onSave({
      icon,
      title: cleanTitle,
      description: description.trim(),
      targetDays: days,
      questIds,
    })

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
        aria-labelledby="campaign-modal-title"
      >

        <div className="habit-modal-header">
          <div>
            <span className="eyebrow">
              {campaign ? 'EDIT CAMPAIGN' : 'NEW CAMPAIGN'}
            </span>

            <h2 id="campaign-modal-title">
              {campaign ? 'Edit Campaign' : 'Start a Campaign'}
            </h2>

            <p>
              A day counts when all of that day's linked quests
              are done. Days do not have to be in a row.
            </p>
          </div>

          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close"
          >
            ×
          </button>
        </div>


        <form onSubmit={handleSubmit} noValidate>

          <div className="form-group">
            <label htmlFor="campaign-title">Campaign Name</label>

            <input
              id="campaign-title"
              type="text"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value)
                setError('')
              }}
              placeholder="e.g. 30 days of fitness"
              maxLength={60}
              autoFocus
            />
          </div>


          <div className="form-group">
            <label htmlFor="campaign-description">
              Why it matters
            </label>

            <input
              id="campaign-description"
              type="text"
              value={description}
              onChange={(event) =>
                setDescription(event.target.value)
              }
              placeholder="Optional"
              maxLength={120}
            />
          </div>


          <div className="form-group">
            <span className="form-label">Choose Icon</span>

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


          <div className="form-group">
            <label htmlFor="campaign-days">Goal in days</label>

            <div className="day-picker">
              {dayPresets
                .filter((preset) => preset >= minDays)
                .map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={
                      'day-option' +
                      (days === preset ? ' selected' : '')
                    }
                    aria-pressed={days === preset}
                    onClick={() => {
                      setTargetDays(String(preset))
                      setError('')
                    }}
                  >
                    {preset}
                  </button>
                ))}

              <input
                id="campaign-days"
                type="number"
                inputMode="numeric"
                min={minDays}
                max={MAX_CAMPAIGN_DAYS}
                value={targetDays}
                onChange={(event) => {
                  setTargetDays(event.target.value)
                  setError('')
                }}
              />
            </div>
          </div>


          <fieldset className="quest-picker">
            <legend>Linked Quests</legend>

            {quests.map((quest) => (
              <label key={quest.id} className="quest-option">
                <input
                  type="checkbox"
                  checked={questIds.includes(quest.id)}
                  onChange={() => toggleQuest(quest.id)}
                />

                <span>{quest.icon}</span>

                <strong>{quest.title}</strong>

                <small>{quest.frequency}</small>
              </label>
            ))}
          </fieldset>


          <div className="reward-preview">
            <div>
              <span>COMPLETION BONUS</span>
              <strong>Paid once, when you reach the goal</strong>
            </div>

            <div className="reward-values">
              <b>
                +{isValidDays ? getCampaignBonusXp(days) : 0} XP
              </b>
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
              Cancel
            </button>

            <button type="submit" className="modal-primary">
              {campaign ? '💾 Save Changes' : '🎯 Start Campaign'}
            </button>
          </div>

        </form>
      </div>
    </div>
  )
}


export default CampaignModal
