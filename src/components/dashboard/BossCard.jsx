import { useGame } from '../../context/GameContext'
import { BOSS_REWARD, getBoss } from '../../utils/boss'


function BossCard() {
  const { game, t } = useGame()
  const { boss } = game

  const { icon, name } = getBoss(boss.week)
  const health = boss.maxHealth - boss.damage
  const percent = (health / boss.maxHealth) * 100

  return (
    <section
      className={'boss-card' + (boss.defeated ? ' defeated' : '')}
    >
      <div className="boss-icon">{boss.defeated ? '🏆' : icon}</div>

      <div className="boss-info">
        <span>{t('WEEKLY BOSS')}</span>

        <div className="boss-title">
          <strong>{t(name)}</strong>
          <b>
            {health} / {boss.maxHealth} HP
          </b>
        </div>

        <div className="boss-bar">
          <div style={{ width: percent + '%' }} />
        </div>

        <p>
          {boss.defeated
            ? t('Defeated! A new boss comes on Monday.')
            : t(
                'Every quest hits it for its XP. Beat it by Sunday: +{xp} XP, +{gold} 🪙',
                BOSS_REWARD
              )}
        </p>
      </div>
    </section>
  )
}


export default BossCard
