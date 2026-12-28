import './Dashboard.css'

import BossCard from './BossCard'
import QuestCard from '../habits/QuestCard'
import { useQuestDialogs } from '../habits/useQuestDialogs'

import { useGame } from '../../context/GameContext'
import { getLocale } from '../../i18n/translate'
import { getChestState } from '../../utils/chest'
import { isScheduledOn } from '../../utils/quests'
import { getAvatarIcon } from '../../utils/shop'

import {
  getLevelTitle,
  getXpRequired,
} from '../../utils/xp'

import {
  getNextStreakMilestone,
  getPreviousStreakMilestone,
} from '../../utils/streak'


const CHEST_TEXT = {
  locked: "Finish today's quests to open the chest.",
  ready: 'All done! Your chest is ready.',
  opened: 'Chest opened. Come back tomorrow!',
}


function getGreeting(date) {
  const hour = date.getHours()

  if (hour < 12) {
    return 'Good morning, {name} 👋'
  }

  return hour < 17
    ? 'Good afternoon, {name} 👋'
    : 'Good evening, {name} 👋'
}


function getMilestonePercent(streak, next) {
  if (!next) {
    return 100
  }

  const from = getPreviousStreakMilestone(streak)?.days ?? 0

  return ((streak - from) / (next.days - from)) * 100
}


function Dashboard() {
  const { game, t, openChest } = useGame()

  const {
    openCreate,
    openEdit,
    openDelete,
    dialogs,
  } = useQuestDialogs()

  const now = new Date()
  const locale = getLocale(game.language)

  const quests = game.quests.filter((quest) =>
    isScheduledOn(quest, now)
  )

  const completedQuests = quests.filter(
    (quest) => quest.completed
  ).length

  const progress =
    quests.length > 0
      ? Math.round((completedQuests / quests.length) * 100)
      : 0

  const xpRequired = getXpRequired(game.level)
  const chest = getChestState(game, now)
  const nextMilestone = getNextStreakMilestone(game.currentStreak)

  const dayText = (count) =>
    t(count === 1 ? '{n} Day' : '{n} Days', { n: count })


  return (
    <div className="dashboard">

      <div className="dashboard-header">
        <div>
          <p className="eyebrow">{t('YOUR ADVENTURE')}</p>

          <h2>{t(getGreeting(now), { name: game.playerName })}</h2>

          <p className="header-subtitle">
            {t('Ready to continue your journey?')}
          </p>
        </div>

        <div className="date-badge">
          <span>📅</span>

          <div>
            <strong>
              {now.toLocaleDateString(locale, { weekday: 'long' })}
            </strong>

            <small>
              {now.toLocaleDateString(locale, {
                day: 'numeric',
                month: 'long',
              })}
            </small>
          </div>
        </div>
      </div>


      <section className="hero-card">
        <div className="hero-glow" />

        <div className="character">
          <div className="character-ring">
            <div className="character-avatar">
              {getAvatarIcon(game)}
            </div>
          </div>

          <div className="character-info">
            <span className="character-title">
              {t(getLevelTitle(game.level))}
            </span>

            <h3>{game.playerName}</h3>

            <div className="level-row">
              <span>{t('Level {n}', { n: game.level })}</span>
              <span>
                {game.xp} / {xpRequired} XP
              </span>
            </div>

            <div className="xp-bar">
              <div
                className="xp-fill"
                style={{
                  width: (game.xp / xpRequired) * 100 + '%',
                }}
              />
            </div>
          </div>
        </div>
      </section>


      <div className="quick-stats">
        <div className="quick-stat">
          <div className="quick-stat-icon">🔥</div>
          <div>
            <strong>{dayText(game.currentStreak)}</strong>
            <span>{t('Current Streak')}</span>
          </div>
        </div>

        <div className="quick-stat">
          <div className="quick-stat-icon">🏆</div>
          <div>
            <strong>{dayText(game.bestStreak)}</strong>
            <span>{t('Best Streak')}</span>
          </div>
        </div>

        <div className="quick-stat">
          <div className="quick-stat-icon">❄️</div>
          <div>
            <strong>{game.streakFreezes}</strong>
            <span>{t('Streak Freezes')}</span>
          </div>
        </div>
      </div>


      <section className="quests-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">{t('DAILY MISSIONS')}</p>
            <h3>{t("Today's Quests")}</h3>
          </div>

          <button
            type="button"
            className="add-habit-button"
            onClick={openCreate}
          >
            {t('+ Add Habit')}
          </button>
        </div>

        <div className="quest-list">
          {quests.length === 0 && (
            <div className="empty-quests">
              <div>🗺️</div>

              <strong>
                {t(
                  game.quests.length === 0
                    ? 'No quests yet'
                    : 'No quests today'
                )}
              </strong>

              <span>
                {t(
                  game.quests.length === 0
                    ? 'Create your first habit and begin your adventure.'
                    : 'Nothing is scheduled for today. Rest, or add something new.'
                )}
              </span>

              <button type="button" onClick={openCreate}>
                {t('+ Create Quest')}
              </button>
            </div>
          )}

          {quests.map((quest) => (
            <QuestCard
              key={quest.id}
              quest={quest}
              onEdit={openEdit}
              onDelete={openDelete}
            />
          ))}
        </div>
      </section>


      <section className={'daily-progress-card chest-' + chest}>
        <div className="progress-icon">
          {chest === 'opened' ? '✅' : '🎁'}
        </div>

        <div className="progress-content">
          <div className="progress-header">
            <div>
              <span>{t('DAILY PROGRESS')}</span>
              <strong>{t(CHEST_TEXT[chest])}</strong>
            </div>

            <b>
              {completedQuests} / {quests.length}
            </b>
          </div>

          <div className="daily-progress-bar">
            <div style={{ width: progress + '%' }} />
          </div>

          {chest === 'ready' && (
            <button
              type="button"
              className="chest-button"
              onClick={openChest}
            >
              {t('Open chest')}
            </button>
          )}
        </div>
      </section>


      <BossCard />


      <section className="streak-progress-card">
        <div className="streak-progress-top">
          <div className="streak-progress-title">
            <div className="streak-flame">🔥</div>

            <div>
              <span>{t('CURRENT STREAK')}</span>
              <strong>{dayText(game.currentStreak)}</strong>
            </div>
          </div>

          {nextMilestone && (
            <div className="next-milestone">
              <span>{t('NEXT MILESTONE')}</span>
              <strong>
                {nextMilestone.icon} {t(nextMilestone.title)}
              </strong>
            </div>
          )}
        </div>

        <div className="streak-progress-bar">
          <div
            className="streak-progress-fill"
            style={{
              width:
                getMilestonePercent(
                  game.currentStreak,
                  nextMilestone
                ) + '%',
            }}
          />
        </div>

        <div className="streak-progress-bottom">
          {nextMilestone ? (
            <>
              <span>
                {t(
                  nextMilestone.days - game.currentStreak === 1
                    ? '🔥 {n} day to {title}'
                    : '🔥 {n} days to {title}',
                  {
                    n: nextMilestone.days - game.currentStreak,
                    title: { t: nextMilestone.title },
                  }
                )}
              </span>

              <span>
                {t('Reward: {n} XP', { n: nextMilestone.xp })}
              </span>
            </>
          ) : (
            <span>{t('🏆 All streak milestones conquered!')}</span>
          )}
        </div>
      </section>


      {dialogs}

    </div>
  )
}


export default Dashboard
