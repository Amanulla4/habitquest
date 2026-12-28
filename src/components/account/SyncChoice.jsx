import { useCloud } from '../../context/CloudContext'
import { useGame } from '../../context/GameContext'


/* Shown once, when this device and the account both have progress. */

function SyncChoice() {
  const { game, t } = useGame()
  const { choice, answerChoice } = useCloud()

  if (!choice) {
    return null
  }

  const options = [
    { id: 'account', label: 'Use the account', game: choice.game },
    { id: 'device', label: 'Use this device', game },
  ]

  return (
    <div className="confirm-overlay">
      <div
        className="confirm-dialog sync-choice"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="choice-title"
      >
        <div className="confirm-icon">🔄</div>

        <h2 id="choice-title">
          {t('Which progress do you want to keep?')}
        </h2>

        <p>
          {t('Your account and this device have different games. The other one is replaced.')}
        </p>

        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => answerChoice(option.id)}
          >
            <strong>{t(option.label)}</strong>
            <span>
              {t('Level {level} · {quests} quests done · {gold} 🪙', {
                level: option.game.level,
                quests: option.game.history.length,
                gold: option.game.gold,
              })}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}


export default SyncChoice
