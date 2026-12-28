import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'

import './Quests.css'
import './Campaigns.css'

import CampaignModal from '../components/campaigns/CampaignModal'
import ConfirmDialog from '../components/common/ConfirmDialog'

import { getQuestAction } from '../components/habits/questText'
import { useGame, useT } from '../context/GameContext'
import { useNow } from '../hooks/useNow'

import {
  getCampaignBonusXp,
  getCampaignProgress,
} from '../utils/campaigns'

import { getDateKey } from '../utils/date'
import { isScheduledOn } from '../utils/quests'


function CampaignCard({
  campaign,
  quests,
  onComplete,
  onEdit,
  onDelete,
}) {
  const t = useT()

  const now = useNow(
    quests.some((quest) => quest.timerStartedAt)
  )

  const { daysDone, percent } = getCampaignProgress(campaign)
  const isFinished = Boolean(campaign.completedAt)

  const countedToday = campaign.completedDays.includes(
    getDateKey(now)
  )

  const linkedQuests = quests.filter((quest) =>
    campaign.questIds.includes(quest.id)
  )


  return (
    <article
      className={
        'campaign-card' + (isFinished ? ' finished' : '')
      }
    >
      <div className="campaign-top">
        <div className="campaign-icon">{campaign.icon}</div>

        <div className="campaign-info">
          <h2>{campaign.title}</h2>

          {campaign.description && <p>{campaign.description}</p>}
        </div>

        <div className="campaign-actions">
          {!isFinished && (
            <button
              type="button"
              className="quest-edit"
              onClick={() => onEdit(campaign)}
              aria-label={t('Edit {title}', {
                title: campaign.title,
              })}
            >
              ✏️
            </button>
          )}

          <button
            type="button"
            className="quest-delete"
            onClick={() => onDelete(campaign)}
            aria-label={t('Delete {title}', {
              title: campaign.title,
            })}
          >
            🗑️
          </button>
        </div>
      </div>


      <div className="campaign-progress-row">
        <strong>
          {t('Day {n} / {total}', {
            n: daysDone,
            total: campaign.targetDays,
          })}
        </strong>

        <span>{percent}%</span>
      </div>

      <div
        className="campaign-bar"
        role="progressbar"
        aria-label={campaign.title}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <div style={{ width: percent + '%' }} />
      </div>


      {isFinished ? (
        <p className="campaign-note done">
          {t('🏆 Campaign complete! +{xp} XP earned.', {
            xp: campaign.bonusXp,
          })}
        </p>
      ) : (
        <>
          <p className="campaign-note">
            {t(
              countedToday
                ? '✅ Today is counted.'
                : "Finish today's linked quests to count this day."
            )}{' '}
            {t('Bonus:')} <b>+{campaign.bonusXp} XP</b>
          </p>

          {linkedQuests.length === 0 && (
            <p className="campaign-note warning">
              {t('⚠️ No quests linked. Edit the campaign to add one.')}
            </p>
          )}

          <div className="campaign-quests">
            {linkedQuests.map((quest) => {
              const isScheduled = isScheduledOn(quest, now)
              const action = getQuestAction(quest, now, t)

              return (
                <button
                  key={quest.id}
                  type="button"
                  className={
                    'campaign-quest' +
                    (quest.completed ? ' done' : '')
                  }
                  disabled={quest.completed || !isScheduled}
                  onClick={() => onComplete(quest.id)}
                  aria-label={action.label}
                >
                  <span>{quest.icon}</span>

                  <strong>{t(quest.title)}</strong>

                  <small>
                    {quest.completed
                      ? t('✓ Done')
                      : !isScheduled
                        ? t('Not today')
                        : action.status
                          ? action.symbol + ' ' + action.status
                          : t('Tap to complete')}
                  </small>
                </button>
              )
            })}
          </div>
        </>
      )}
    </article>
  )
}


function Campaigns() {
  const {
    game,
    t,
    tapQuest,
    createCampaign,
    updateCampaign,
    deleteCampaign,
  } = useGame()

  const [open, setOpen] = useState(null)

  const close = useCallback(() => setOpen(null), [])

  const { campaigns, quests } = game

  const active = campaigns.filter((item) => !item.completedAt)
  const finished = campaigns.filter((item) => item.completedAt)


  const saveCampaign = (values) => {
    const campaign = {
      ...values,
      bonusXp: getCampaignBonusXp(values.targetDays),
    }

    if (open.type === 'edit') {
      updateCampaign({ ...campaign, id: open.campaign.id })
      return
    }

    createCampaign({
      ...campaign,
      id: 'campaign-' + Date.now(),
      createdAt: new Date().toISOString(),
      completedDays: [],
      completedAt: null,
    })
  }


  const renderCard = (campaign) => (
    <CampaignCard
      key={campaign.id}
      campaign={campaign}
      quests={quests}
      onComplete={tapQuest}
      onEdit={() => setOpen({ type: 'edit', campaign })}
      onDelete={() => setOpen({ type: 'delete', campaign })}
    />
  )


  return (
    <div className="campaigns-page">

      <div className="page-header">
        <div>
          <p className="eyebrow">{t('LONG ADVENTURES')}</p>

          <h1>{t('Campaigns')}</h1>

          <p className="page-subtitle">
            {t('Turn daily quests into a bigger goal and earn a bonus.')}
          </p>
        </div>

        {quests.length > 0 && (
          <button
            type="button"
            className="primary-button"
            onClick={() => setOpen({ type: 'create' })}
          >
            {t('+ New Campaign')}
          </button>
        )}
      </div>


      {campaigns.length === 0 && (
        <div className="empty-quests">
          <div>🏰</div>

          <strong>{t('No campaigns yet')}</strong>

          <span>
            {t(
              quests.length === 0
                ? 'Campaigns are built from quests. Create a quest first.'
                : 'Pick a goal like 7 days, link your quests, and start.'
            )}
          </span>

          {quests.length === 0 ? (
            <Link to="/quests" className="not-found-link">
              {t('Go to Quests')}
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setOpen({ type: 'create' })}
            >
              {t('+ Start First Campaign')}
            </button>
          )}
        </div>
      )}


      {active.length > 0 && (
        <div className="campaign-list">{active.map(renderCard)}</div>
      )}


      {finished.length > 0 && (
        <section className="campaigns-finished">
          <h3>{t('Completed')}</h3>

          <div className="campaign-list">
            {finished.map(renderCard)}
          </div>
        </section>
      )}


      {open?.type === 'delete' && (
        <ConfirmDialog
          icon="🗑️"
          title={t('Delete "{title}"?', {
            title: open.campaign.title,
          })}
          message={t('Its progress is removed. Your quests and earned XP stay.')}
          confirmLabel={t('Delete')}
          onCancel={close}
          onConfirm={() => {
            deleteCampaign(open.campaign.id)
            close()
          }}
        />
      )}

      {(open?.type === 'create' || open?.type === 'edit') && (
        <CampaignModal
          quests={quests}
          campaign={open.campaign}
          onSave={saveCampaign}
          onClose={close}
        />
      )}

    </div>
  )
}


export default Campaigns
