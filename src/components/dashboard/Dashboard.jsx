import { useState } from 'react'

import './Dashboard.css'

import HabitModal from '../habits/HabitModal'

import { useGame } from '../../context/GameContext'

import { isScheduledOn } from '../../utils/quests'

import {
  getLevelTitle,
  getXpRequired,
} from '../../utils/xp'

import {
  getNextStreakMilestone,
  getPreviousStreakMilestone,
} from '../../utils/streak'


function getGreeting(date) {
  const hour = date.getHours()

  if (hour < 12) {
    return 'Good morning'
  }

  return hour < 17
    ? 'Good afternoon'
    : 'Good evening'
}


function Dashboard() {
  const {
    game,
    completeQuest,
    createQuest,
    updateQuest,
    deleteQuest,
  } = useGame()

  const {
    playerName,
    level,
    xp,
    gold,
    currentStreak,
    bestStreak,
  } = game

  const now = new Date()

  const quests =
    game.quests.filter(
      (quest) =>
        isScheduledOn(quest, now)
    )


  /*
  =========================================
  MODAL STATE
  =========================================
  */

  const [showHabitModal, setShowHabitModal] =
    useState(false)

  const [editingHabit, setEditingHabit] =
    useState(null)


  /*
  =========================================
  CALCULATIONS
  =========================================
  */

  const completedQuests =
    quests.filter(
      (quest) =>
        quest.completed
    ).length

  const totalQuests =
    quests.length

  const progress =
    totalQuests > 0
      ? Math.round(
          (completedQuests /
            totalQuests) *
          100
        )
      : 0

  const currentXpRequired =
    getXpRequired(level)


  /*
  =========================================
  STREAK MILESTONE CALCULATIONS
  =========================================
  */

  const nextMilestone =
    getNextStreakMilestone(
      currentStreak
    )

  const previousMilestone =
    getPreviousStreakMilestone(
      currentStreak
    )

  const previousMilestoneDays =
    previousMilestone?.days ?? 0

  const nextMilestoneDays =
    nextMilestone?.days ??
    previousMilestoneDays

  const milestoneRange =
    nextMilestoneDays -
    previousMilestoneDays

  const milestoneProgress =
    nextMilestone && milestoneRange > 0
      ? Math.min(
          100,
          Math.max(
            0,
            ((currentStreak -
              previousMilestoneDays) /
              milestoneRange) *
              100
          )
        )
      : 100

  const daysToNextMilestone =
    nextMilestone
      ? Math.max(
          0,
          nextMilestone.days -
            currentStreak
        )
      : 0


  /*
  =========================================
  OPEN CREATE MODAL
  =========================================
  */

  const openCreateHabit = () => {
    setEditingHabit(null)
    setShowHabitModal(true)
  }


  /*
  =========================================
  OPEN EDIT MODAL
  =========================================
  */

  const openEditHabit = (
    habit
  ) => {
    setEditingHabit(habit)
    setShowHabitModal(true)
  }


  /*
  =========================================
  CLOSE MODAL
  =========================================
  */

  const closeHabitModal = () => {
    setShowHabitModal(false)
    setEditingHabit(null)
  }


  /*
  =========================================
  DELETE HABIT
  =========================================
  */

  const confirmDelete = (
    questId
  ) => {
    if (
      window.confirm(
        'Delete this quest?'
      )
    ) {
      deleteQuest(questId)
    }
  }


  /*
  =========================================
  RENDER
  =========================================
  */

  return (
    <div className="dashboard">

      {/* HEADER */}

      <div className="dashboard-header">

        <div>

          <p className="eyebrow">
            YOUR ADVENTURE
          </p>

          <h2>
            {getGreeting(now)},{' '}
            <span>
              {playerName}
            </span>
            {' '}👋
          </h2>

          <p className="header-subtitle">
            Ready to continue your journey?
          </p>

        </div>


        <div className="date-badge">

          <span>
            📅
          </span>

          <div>

            <strong>
              {now.toLocaleDateString(
                'en-US',
                {
                  weekday: 'long',
                }
              )}
            </strong>

            <small>
              {now.toLocaleDateString(
                'en-US',
                {
                  day: 'numeric',
                  month: 'long',
                }
              )}
            </small>

          </div>

        </div>

      </div>


      {/* HERO */}

      <section className="hero-card">

        <div className="hero-glow" />

        <div className="character">

          <div className="character-ring">

            <div className="character-avatar">
              🧙
            </div>

          </div>


          <div className="character-info">

            <span className="character-title">
              {getLevelTitle(level).toUpperCase()}{' '}
              ADVENTURER
            </span>

            <h3>
              {playerName}
            </h3>

            <div className="level-row">

              <span>
                LEVEL {level}
              </span>

              <span>
                {xp} / {currentXpRequired} XP
              </span>

            </div>


            <div className="xp-bar">

              <div
                className="xp-fill"
                style={{
                  width:
                    Math.min(
                      (xp /
                        currentXpRequired) *
                      100,
                      100
                    ) + '%',
                }}
              />

            </div>

          </div>

        </div>


        {/* RESOURCES */}

        <div className="resources">

          <div className="resource">

            <span className="resource-icon">
              ❤️
            </span>

            <div>

              <small>
                HP
              </small>

              <strong>
                100 / 100
              </strong>

            </div>

          </div>


          <div className="resource">

            <span className="resource-icon">
              ⚡
            </span>

            <div>

              <small>
                ENERGY
              </small>

              <strong>
                85 / 100
              </strong>

            </div>

          </div>


          <div className="resource">

            <span className="resource-icon">
              🪙
            </span>

            <div>

              <small>
                GOLD
              </small>

              <strong>
                {gold}
              </strong>

            </div>

          </div>


          <div className="resource">

            <span className="resource-icon">
              💎
            </span>

            <div>

              <small>
                GEMS
              </small>

              <strong>
                0
              </strong>

            </div>

          </div>

        </div>

      </section>


      {/* QUICK STATS */}

      <div className="quick-stats">

        <div className="quick-stat">

          <div className="quick-stat-icon">
            🔥
          </div>

          <div>

            <strong>
              {currentStreak} Day
            </strong>

            <span>
              Current Streak
            </span>

          </div>

        </div>


        <div className="quick-stat">

          <div className="quick-stat-icon">
            ⚔️
          </div>

          <div>

            <strong>
              {completedQuests} / {totalQuests}
            </strong>

            <span>
              Today's Quests
            </span>

          </div>

        </div>


        <div className="quick-stat">

          <div className="quick-stat-icon">
            🏆
          </div>

          <div>

            <strong>
              {bestStreak} Days
            </strong>

            <span>
              Best Streak
            </span>

          </div>

        </div>

      </div>


      {/* STREAK PROGRESS */}

      <section className="streak-progress-card">

        <div className="streak-progress-top">

          <div className="streak-progress-title">

            <div className="streak-flame">
              🔥
            </div>

            <div>

              <span>
                CURRENT STREAK
              </span>

              <strong>
                {currentStreak} Day
                {currentStreak !== 1
                  ? 's'
                  : ''}
              </strong>

            </div>

          </div>


          {nextMilestone && (
            <div className="next-milestone">

              <span>
                NEXT MILESTONE
              </span>

              <strong>
                {nextMilestone.icon}{' '}
                {nextMilestone.title}
              </strong>

            </div>
          )}

        </div>


        <div className="streak-progress-bar">

          <div
            className="streak-progress-fill"
            style={{
              width:
                milestoneProgress + '%',
            }}
          />

        </div>


        <div className="streak-progress-bottom">

          {nextMilestone ? (

            <span>
              🔥 {daysToNextMilestone}{' '}
              {daysToNextMilestone === 1
                ? 'day'
                : 'days'}{' '}
              until{' '}
              <strong>
                {nextMilestone.days}
              </strong>{' '}
              days
            </span>

          ) : (

            <span>
              🏆 All streak milestones
              conquered!
            </span>

          )}


          {nextMilestone && (
            <span>
              Reward:{' '}
              <strong>
                {nextMilestone.reward}
              </strong>
            </span>
          )}

        </div>

      </section>


      {/* QUESTS */}

      <section className="quests-section">

        <div className="section-heading">

          <div>

            <p className="eyebrow">
              DAILY MISSIONS
            </p>

            <h3>
              Today's Quests
            </h3>

          </div>


          <button
            className="add-habit-button"
            onClick={
              openCreateHabit
            }
          >
            + Add Habit
          </button>

        </div>


        <div className="quest-list">

          {quests.length === 0 ? (

            <div className="empty-quests">

              <div>
                🗺️
              </div>

              <strong>
                No quests yet
              </strong>

              <span>
                Create your first habit
                and begin your adventure.
              </span>

              <button
                onClick={
                  openCreateHabit
                }
              >
                + Create First Quest
              </button>

            </div>

          ) : (

            quests.map(
              (quest) => (

                <div
                  key={quest.id}
                  className={
                    'quest-card' +
                    (quest.completed
                      ? ' completed'
                      : '')
                  }
                >

                  <div className="quest-icon">
                    {quest.icon}
                  </div>


                  <div className="quest-info">

                    <strong>
                      {quest.title}
                    </strong>

                    <span>
                      {quest.subtitle}
                    </span>


                    <div className="quest-tags">

                      <small
                        className={
                          'difficulty-tag ' +
                          (quest.difficulty
                            ? quest.difficulty.toLowerCase()
                            : '')
                        }
                      >
                        {quest.difficulty ||
                          'Normal'}
                      </small>

                      <small>
                        {quest.category ||
                          'Habit'}
                      </small>

                    </div>

                  </div>


                  <div className="quest-reward">

                    <span>
                      +{quest.xp}
                    </span>

                    <small>
                      XP
                    </small>

                    <small>
                      +{quest.gold} 🪙
                    </small>

                  </div>


                  <button
                    className={
                      'quest-check' +
                      (quest.completed
                        ? ' checked'
                        : '')
                    }
                    onClick={() =>
                      completeQuest(
                        quest.id
                      )
                    }
                    disabled={
                      quest.completed
                    }
                    aria-label={
                      'Complete ' + quest.title
                    }
                  >
                    {quest.completed
                      ? '✓'
                      : ''}
                  </button>


                  <button
                    className="quest-edit"
                    onClick={() =>
                      openEditHabit(
                        quest
                      )
                    }
                    aria-label={
                      'Edit ' + quest.title
                    }
                  >
                    ✏️
                  </button>


                  <button
                    className="quest-delete"
                    onClick={() =>
                      confirmDelete(
                        quest.id
                      )
                    }
                    aria-label={
                      'Delete ' + quest.title
                    }
                  >
                    🗑️
                  </button>

                </div>

              )
            )

          )}

        </div>

      </section>


      {/* DAILY PROGRESS */}

      <section className="daily-progress-card">

        <div className="progress-icon">
          🏆
        </div>


        <div className="progress-content">

          <div className="progress-header">

            <div>

              <span>
                DAILY PROGRESS
              </span>

              <strong>
                {progress === 100
                  ? 'All quests completed! 🎉'
                  : 'Keep going, Adventurer!'}
              </strong>

            </div>


            <b>
              {progress}%
            </b>

          </div>


          <div className="daily-progress-bar">

            <div
              style={{
                width:
                  progress + '%',
              }}
            />

          </div>

        </div>

      </section>


      {/* HABIT MODAL */}

      {showHabitModal && (

        <HabitModal

          key={
            editingHabit?.id ?? 'new'
          }

          onClose={
            closeHabitModal
          }

          onCreate={
            createQuest
          }

          onUpdate={
            updateQuest
          }

          editingHabit={
            editingHabit
          }

        />

      )}

    </div>
  )
}


export default Dashboard
