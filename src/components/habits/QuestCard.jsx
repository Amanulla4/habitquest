import './QuestCard.css'


function QuestCard({
  quest,
  isScheduled = true,
  showFrequency = false,
  onComplete,
  onEdit,
  onDelete,
}) {
  return (
    <div
      className={
        'quest-card' +
        (quest.completed ? ' completed' : '')
      }
    >
      <div className="quest-icon">{quest.icon}</div>

      <div className="quest-info">
        <strong>{quest.title}</strong>

        <span>{quest.subtitle}</span>

        <div className="quest-tags">
          <small
            className={
              'difficulty-tag ' +
              (quest.difficulty || '').toLowerCase()
            }
          >
            {quest.difficulty || 'Normal'}
          </small>

          <small>{quest.category || 'Habit'}</small>

          {showFrequency && quest.frequency && (
            <small>{quest.frequency}</small>
          )}

          {!isScheduled && (
            <small className="rest-tag">Not today</small>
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
          'quest-check' +
          (quest.completed ? ' checked' : '')
        }
        onClick={() => onComplete(quest.id)}
        disabled={quest.completed || !isScheduled}
        aria-label={
          (quest.completed ? 'Completed ' : 'Complete ') +
          quest.title
        }
      >
        {quest.completed ? '✓' : ''}
      </button>

      <button
        type="button"
        className="quest-edit"
        onClick={() => onEdit(quest)}
        aria-label={'Edit ' + quest.title}
      >
        ✏️
      </button>

      <button
        type="button"
        className="quest-delete"
        onClick={() => onDelete(quest)}
        aria-label={'Delete ' + quest.title}
      >
        🗑️
      </button>
    </div>
  )
}


export default QuestCard
