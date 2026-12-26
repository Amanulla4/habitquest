import { getDateKey } from './date'
import { isScheduledOn } from './quests'


/*
=========================================
CAMPAIGN RULES

A campaign is a goal of N days. A day
counts once every linked quest scheduled
for that day is done. Days do not have
to be in a row. Weekly quests never
block a day.
=========================================
*/

export const MIN_CAMPAIGN_DAYS = 2
export const MAX_CAMPAIGN_DAYS = 365

const BONUS_XP_PER_DAY = 15


export function getCampaignBonusXp(targetDays) {
  return targetDays * BONUS_XP_PER_DAY
}


export function getCampaignProgress(campaign) {
  const daysDone = Math.min(
    campaign.completedDays.length,
    campaign.targetDays
  )

  return {
    daysDone,
    percent: Math.round((daysDone / campaign.targetDays) * 100),
  }
}


/*
=========================================
DOES TODAY COUNT?
=========================================
*/

export function isCampaignDayDone(campaign, quests, now = new Date()) {
  const today = getDateKey(now)

  const linked = quests.filter((quest) =>
    campaign.questIds.includes(quest.id)
  )

  const doneToday = (quest) =>
    quest.completed && quest.lastCompletedDate === today

  const required = linked.filter(
    (quest) =>
      quest.frequency !== 'Weekly' && isScheduledOn(quest, now)
  )

  return linked.some(doneToday) && required.every(doneToday)
}


/*
=========================================
UPDATE CAMPAIGNS

Marks today where it counts and closes
campaigns that reached their target. A
closed campaign is never touched again,
so its bonus can only be paid once.
=========================================
*/

export function updateCampaigns(campaigns, quests, now = new Date()) {
  const today = getDateKey(now)
  const finished = []
  let changed = false

  const next = campaigns.map((campaign) => {
    if (campaign.completedAt) {
      return campaign
    }

    const countsToday =
      !campaign.completedDays.includes(today) &&
      isCampaignDayDone(campaign, quests, now)

    const completedDays = countsToday
      ? [...campaign.completedDays, today]
      : campaign.completedDays

    const isFinished =
      completedDays.length >= campaign.targetDays

    if (!countsToday && !isFinished) {
      return campaign
    }

    changed = true

    const updated = {
      ...campaign,
      completedDays,
      completedAt: isFinished ? now.toISOString() : null,
    }

    if (isFinished) {
      finished.push(updated)
    }

    return updated
  })

  return {
    campaigns: changed ? next : campaigns,
    finished,
  }
}
