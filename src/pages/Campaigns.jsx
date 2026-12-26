import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'

import './Quests.css'
import './Campaigns.css'

import CampaignModal from '../components/campaigns/CampaignModal'
import ConfirmDialog from '../components/common/ConfirmDialog'

import { useGame } from '../context/GameContext'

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
  const now = new Date()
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
              aria-label={'Edit ' + campaign.title}
            >
              ✏️
            </button>
          )}

          <button
            type="button"
            className="quest-delete"
            onClick={() => onDelete(campaign)}
            aria-label={'Delete ' + campaign.title}
          >
            🗑️
          </button>
        </div>
      </div>


      <div className="campaign-progress-row">
        <strong>
          Day {daysDone} / {campaign.targetDays}
        </strong>

        <span>{percent}%</span>
      </div>

      <div
        className="campaign-bar"
        role="progressbar"
        aria-label={campaign.title + ' progress'}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <div style={{ width: percent + '%' }} />
      </div>


      {isFinished ? (
        <p className="campaign-note done">
          🏆 Campaign complete! +{campaign.bonusXp} XP earned.
        </p>
      ) : (
        <>
          <p className="campaign-note">
            {countedToday
              ? '✅ Today is counted.'
              : 'Finish today\'s linked quests to count this day.'}
            {' '}Bonus: <b>+{campaign.bonusXp} XP</b>
          </p>

          {linkedQuests.length === 0 && (
            <p className="campaign-note warning">
              ⚠️ No quests linked. Edit the campaign to add one.
            </p>
          )}

          <div className="campaign-quests">
            {linkedQuests.map((quest) => {
              const isScheduled = isScheduledOn(quest, now)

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
                  aria-label={
                    (quest.completed
                      ? 'Completed '
                      : 'Complete ') + quest.title
                  }
                >
                  <span>{quest.icon}</span>

                  <strong>{quest.title}</strong>

                  <small>
                    {quest.completed
                      ? '✓ Done'
                      : isScheduled
                        ? 'Tap to complete'
                        : 'Not today'}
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
    completeQuest,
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
      onComplete={completeQuest}
      onEdit={() => setOpen({ type: 'edit', campaign })}
      onDelete={() => setOpen({ type: 'delete', campaign })}
    />
  )


  return (
    <div className="campaigns-page">

      <div className="page-header">
        <div>
          <p className="eyebrow">LONG ADVENTURES</p>

          <h1>Campaigns</h1>

          <p className="page-subtitle">
            Turn daily quests into a bigger goal and earn a bonus.
          </p>
        </div>

        {quests.length > 0 && (
          <button
            type="button"
            className="primary-button"
            onClick={() => setOpen({ type: 'create' })}
          >
            + New Campaign
          </button>
        )}
      </div>


      {campaigns.length === 0 && (
        <div className="empty-quests">
          <div>🏰</div>

          <strong>No campaigns yet</strong>

          <span>
            {quests.length === 0
              ? 'Campaigns are built from quests. Create a quest first.'
              : 'Pick a goal like 7 days, link your quests, and start.'}
          </span>

          {quests.length === 0 ? (
            <Link to="/quests" className="not-found-link">
              Go to Quests
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setOpen({ type: 'create' })}
            >
              + Start First Campaign
            </button>
          )}
        </div>
      )}


      {active.length > 0 && (
        <div className="campaign-list">{active.map(renderCard)}</div>
      )}


      {finished.length > 0 && (
        <section className="campaigns-finished">
          <h3>Completed</h3>

          <div className="campaign-list">
            {finished.map(renderCard)}
          </div>
        </section>
      )}


      {open?.type === 'delete' && (
        <ConfirmDialog
          icon="🗑️"
          title={'Delete "' + open.campaign.title + '"?'}
          message="Its progress is removed. Your quests and earned XP stay."
          confirmLabel="Delete"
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
