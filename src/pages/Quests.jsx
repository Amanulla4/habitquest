import { useState } from 'react'

import './Quests.css'

import QuestCard from '../components/habits/QuestCard'
import { useQuestDialogs } from '../components/habits/useQuestDialogs'

import { useGame } from '../context/GameContext'
import { isScheduledOn } from '../utils/quests'


const STATUS_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'todo', label: 'To do' },
  { id: 'done', label: 'Done' },
  { id: 'rest', label: 'Not today' },
]


function getStatus(quest, now) {
  if (quest.completed) {
    return 'done'
  }

  return isScheduledOn(quest, now) ? 'todo' : 'rest'
}


function Quests() {
  const { game, t } = useGame()

  const {
    openCreate,
    openEdit,
    openDelete,
    dialogs,
  } = useQuestDialogs()

  const [status, setStatus] = useState('all')
  const [category, setCategory] = useState('All')

  const now = new Date()

  const categories = [
    ...new Set(
      game.quests.map((quest) => quest.category || 'Other')
    ),
  ].sort()

  /*
  The chosen category disappears when its
  last quest is deleted: show all then.
  */

  const activeCategory = categories.includes(category)
    ? category
    : 'All'

  const inCategory = game.quests.filter(
    (quest) =>
      activeCategory === 'All' ||
      (quest.category || 'Other') === activeCategory
  )

  const visibleQuests = inCategory.filter(
    (quest) =>
      status === 'all' || getStatus(quest, now) === status
  )

  const countFor = (statusId) =>
    statusId === 'all'
      ? inCategory.length
      : inCategory.filter(
          (quest) => getStatus(quest, now) === statusId
        ).length


  return (
    <div className="quests-page">

      <div className="page-header">
        <div>
          <p className="eyebrow">{t('QUEST BOARD')}</p>

          <h1>{t('Quests')}</h1>

          <p className="page-subtitle">
            {t('Every habit you are building, in one place.')}
          </p>
        </div>

        <button
          type="button"
          className="primary-button"
          onClick={openCreate}
        >
          {t('+ New Quest')}
        </button>
      </div>


      {game.quests.length > 0 && (
        <div className="quest-filters">
          <div
            className="filter-tabs"
            role="group"
            aria-label={t('Filter by status')}
          >
            {STATUS_FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                className={
                  'filter-tab' +
                  (status === filter.id ? ' active' : '')
                }
                aria-pressed={status === filter.id}
                onClick={() => setStatus(filter.id)}
              >
                {t(filter.label)} <b>{countFor(filter.id)}</b>
              </button>
            ))}
          </div>

          <select
            className="filter-select"
            aria-label={t('Filter by category')}
            value={activeCategory}
            onChange={(event) => setCategory(event.target.value)}
          >
            <option value="All">{t('All categories')}</option>

            {categories.map((item) => (
              <option key={item} value={item}>
                {t(item)}
              </option>
            ))}
          </select>
        </div>
      )}


      {game.quests.length === 0 && (
        <div className="empty-quests">
          <div>🗺️</div>

          <strong>{t('No quests yet')}</strong>

          <span>
            {t('Create your first habit and begin your adventure.')}
          </span>

          <button type="button" onClick={openCreate}>
            {t('+ Create Quest')}
          </button>
        </div>
      )}


      {game.quests.length > 0 && visibleQuests.length === 0 && (
        <div className="empty-quests">
          <div>🔍</div>

          <strong>{t('No quests match this filter')}</strong>

          <button
            type="button"
            onClick={() => {
              setStatus('all')
              setCategory('All')
            }}
          >
            {t('Show all quests')}
          </button>
        </div>
      )}


      <div className="quest-list">
        {visibleQuests.map((quest) => (
          <QuestCard
            key={quest.id}
            quest={quest}
            isScheduled={isScheduledOn(quest, now)}
            showFrequency
            onEdit={openEdit}
            onDelete={openDelete}
          />
        ))}
      </div>


      {dialogs}

    </div>
  )
}


export default Quests
