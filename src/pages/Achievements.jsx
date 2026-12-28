import { useState } from 'react'

import './Achievements.css'
import './Quests.css'

import ShareCard from '../components/share/ShareCard'

import {
  ACHIEVEMENTS,
  getAchievementProgress,
} from '../utils/achievements'

import { countRewardedQuests } from '../utils/game'
import { useGame } from '../context/GameContext'


function Achievements() {

  const { game, t } = useGame()

  const {
    history,
    unlockedAchievements,
    currentStreak,
    level,
  } = game

  const [isSharing, setIsSharing] = useState(false)

  const stats = {
    completedQuestCount:
      countRewardedQuests(history),
    currentStreak,
    level,
  }

  const unlockedCount =
    unlockedAchievements.length

  const totalCount =
    ACHIEVEMENTS.length


  return (

    <div className="achievements-page">


      {/* HEADER */}

      <div className="achievements-header">

        <div>

          <p className="eyebrow">
            {t('HALL OF FAME')}
          </p>

          <h1>
            {t('Achievements')}
          </h1>

          <p className="achievements-subtitle">
            {t('Track every milestone on your adventure.')}
          </p>

        </div>


        <div className="achievements-count">

          <strong>
            {unlockedCount} / {totalCount}
          </strong>

          <span>
            {t('Unlocked')}
          </span>

        </div>

      </div>

      <button
        type="button"
        className="primary-button share-button"
        onClick={() => setIsSharing(true)}
      >
        {t('📤 Share my progress')}
      </button>

      {isSharing && (
        <ShareCard onClose={() => setIsSharing(false)} />
      )}



      {/* GRID */}

      <div className="achievements-grid">

        {ACHIEVEMENTS.map(
          (achievement) => {

            const isUnlocked =
              unlockedAchievements.includes(
                achievement.id
              )

            const progress =
              getAchievementProgress(
                achievement,
                stats
              )

            const progressPercent =
              Math.round(
                (progress /
                  achievement.requirement) *
                100
              )

            return (

              <div
                key={achievement.id}
                className={
                  'achievement-card' +
                  (isUnlocked
                    ? ' unlocked'
                    : '')
                }
              >

                <div className="achievement-icon">
                  {isUnlocked
                    ? achievement.icon
                    : '🔒'}
                </div>


                <div className="achievement-info">

                  <strong>
                    {t(achievement.title)}
                  </strong>

                  <span>
                    {t(achievement.description)}
                  </span>


                  {!isUnlocked && (

                    <div className="achievement-progress">

                      <div className="achievement-progress-bar">

                        <div
                          style={{
                            width:
                              progressPercent + '%',
                          }}
                        />

                      </div>

                      <small>
                        {progress} / {achievement.requirement}
                      </small>

                    </div>

                  )}


                  <div className="achievement-reward">

                    <small>
                      +{achievement.rewardXp} XP
                    </small>

                    <small>
                      +{achievement.rewardGold} 🪙
                    </small>

                  </div>

                </div>


                {isUnlocked && (
                  <div className="achievement-check">
                    ✓
                  </div>
                )}

              </div>

            )

          }
        )}

      </div>

    </div>

  )

}


export default Achievements
