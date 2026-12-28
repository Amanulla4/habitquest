import './QuestCard.css'

import { useGame } from '../../context/GameContext'
import { useNow } from '../../hooks/useNow'
import { getFrequencyText, getQuestAction } from './questText'


function QuestCard({
  quest,
  isScheduled = true,
  showFrequency = false,
  onEdit,
  onDelete,
}) {
  const { t, tapQuest, addProgress } = useGame()

  const isRunning = Boolean(quest.timerStartedAt)
  const now = useNow(isRunning)
  const action = getQuestAction(quest, now, t)

  return (
    <div
      className={
        'quest-card' +
        (quest.completed ? ' completed' : '') +
        (isRunning ? ' running' : '')
      }
    >
      <div className="quest-icon">{quest.icon}</div>

      <div className="quest-info">
        <strong>{t(quest.title)}</strong>

        <span>{t(quest.subtitle)}</span>

        {action.status && isScheduled && (
          <div className="quest-progress">
            {quest.goalType === 'count' && (
              <button
                type="button"
                onClick={() => addProgress(quest.id, -1)}
                disabled={quest.progress === 0}
                aria-label={t('Take 1 off {title}', {
                  title: quest.title,
                })}
              >
                −
              </button>
            )}

            <div className="quest-progress-bar">
              <div style={{ width: action.percent + '%' }} />
            </div>

            <b>{action.status}</b>
          </div>
        )}

        <div className="quest-tags">
          <small
            className={
              'difficulty-tag ' +
              (quest.difficulty || '').toLowerCase()
            }
          >
            {t(quest.difficulty || 'Normal')}
          </small>

          <small>{t(quest.category || 'Habit')}</small>

          {showFrequency && quest.frequency && (
            <small>{getFrequencyText(quest, t)}</small>
          )}

          {!isScheduled && (
            <small className="rest-tag">{t('Not today')}</small>
          )}
        </div>
      </div>

      <div className="quest-reward">
        <span>+{quest.xp}</span>
        <small>XP</small>
        <small>+{quest.gold} 🪙</small>
      </div>

      <button
        type="button"
        className={
          'quest-check ' +
          quest.goalType +
          (quest.completed ? ' checked' : '')
        }
        onClick={() => tapQuest(quest.id)}
        disabled={quest.completed || !isScheduled}
        aria-label={action.label}
      >
        {action.symbol}
      </button>

      <button
        type="button"
        className="quest-edit"
        onClick={() => onEdit(quest)}
        aria-label={t('Edit {title}', { title: quest.title })}
      >
        ✏️
      </button>

      <button
        type="button"
        className="quest-delete"
        onClick={() => onDelete(quest)}
        aria-label={t('Delete {title}', { title: quest.title })}
      >
        🗑️
      </button>
    </div>
  )
}


export default QuestCard
