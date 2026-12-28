import { useGame } from '../../context/GameContext'
import { getHabitScores } from '../../utils/stats'


function HabitScores() {
  const { game, t } = useGame()
  const scores = getHabitScores(game)


  return (
    <section className="activity-card">
      <div className="activity-header">
        <div>
          <p className="eyebrow">{t('LAST 30 DAYS')}</p>
          <h2>{t('Your habits, best to weakest')}</h2>
        </div>
      </div>

      {scores.length === 0 && (
        <p className="scores-empty">
          {t('Play for 3 days to see which habits are strong and which need care.')}
        </p>
      )}

      <div className="score-list">
        {scores.map(({ quest, done, chances, percent }) => (
          <div key={quest.id} className="score">
            <span>{quest.icon}</span>

            <div>
              <div className="score-title">
                <strong>{t(quest.title)}</strong>
                <small>
                  {done} / {chances} · {percent}%
                </small>
              </div>

              <div className="score-bar">
                <div style={{ width: percent + '%' }} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}


export default HabitScores
