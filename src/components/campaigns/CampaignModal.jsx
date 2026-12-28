import { useState } from 'react'

import '../habits/HabitModal.css'
import './CampaignModal.css'

import { getFrequencyText } from '../habits/questText'
import { useT } from '../../context/GameContext'
import { useEscapeKey } from '../../hooks/useEscapeKey'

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
  const t = useT()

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


  useEscapeKey(onClose)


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

    if (!cleanTitle) {
      setError(t('Give your campaign a name first.'))
      return
    }

    if (cleanTitle.length < 2) {
      setError(t('Campaign name needs at least 2 letters.'))
      return
    }

    if (!isValidDays) {
      setError(
        t('Choose a goal between {min} and {max}.', {
          min: minDays,
          max: MAX_CAMPAIGN_DAYS,
        })
      )
      return
    }

    if (questIds.length === 0) {
      setError(t('Link at least one quest.'))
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
              {t(campaign ? 'EDIT CAMPAIGN' : 'NEW CAMPAIGN')}
            </span>

            <h2 id="campaign-modal-title">
              {t(campaign ? 'Edit Campaign' : 'Start a Campaign')}
            </h2>

            <p>
              {t("A day counts when all of that day's linked quests are done. Days do not have to be in a row.")}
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
            <label htmlFor="campaign-title">{t('Campaign Name')}</label>

            <input
              id="campaign-title"
              type="text"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value)
                setError('')
              }}
              placeholder={t('e.g. 30 days of fitness')}
              maxLength={60}
              autoFocus
            />
          </div>


          <div className="form-group">
            <label htmlFor="campaign-description">
              {t('Why it matters')}
            </label>

            <input
              id="campaign-description"
              type="text"
              value={description}
              onChange={(event) =>
                setDescription(event.target.value)
              }
              placeholder={t('Optional')}
              maxLength={120}
            />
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


          <div className="form-group">
            <label htmlFor="campaign-days">{t('Goal in days')}</label>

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
            <legend>{t('Linked Quests')}</legend>

            {quests.map((quest) => (
              <label key={quest.id} className="quest-option">
                <input
                  type="checkbox"
                  checked={questIds.includes(quest.id)}
                  onChange={() => toggleQuest(quest.id)}
                />

                <span>{quest.icon}</span>

                <strong>{t(quest.title)}</strong>

                <small>{getFrequencyText(quest, t)}</small>
              </label>
            ))}
          </fieldset>


          <div className="reward-preview">
            <div>
              <span>{t('COMPLETION BONUS')}</span>
              <strong>{t('Paid once, when you reach the goal')}</strong>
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
              {t('Cancel')}
            </button>

            <button type="submit" className="modal-primary">
              {t(campaign ? '💾 Save Changes' : '🎯 Start Campaign')}
            </button>
          </div>

        </form>
      </div>
    </div>
  )
}


export default CampaignModal
