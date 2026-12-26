export function getXpRequired(level) {
  return 100 + (level - 1) * 50
}

export function calculateLevel(xp, startingLevel = 1) {
  let level = startingLevel
  let remainingXp = xp

  while (remainingXp >= getXpRequired(level)) {
    remainingXp -= getXpRequired(level)
    level += 1
  }

  return {
    level,
    xp: remainingXp,
    xpRequired: getXpRequired(level),
    leveledUp: level > startingLevel,
  }
}

export function addXp(currentXp, currentLevel, amount) {
  const totalXp =
    currentXp +
    amount

  return calculateLevel(
    totalXp,
    currentLevel
  )
}


/*
=========================================
LEVEL TITLES (highest first)
=========================================
*/

const LEVEL_TITLES = [
  { level: 30, title: 'Legendary' },
  { level: 20, title: 'Master' },
  { level: 15, title: 'Elite' },
  { level: 10, title: 'Veteran' },
  { level: 5, title: 'Skilled' },
  { level: 3, title: 'Apprentice' },
  { level: 1, title: 'Novice' },
]


export function getLevelTitle(level) {
  const match = LEVEL_TITLES.find(
    (item) => level >= item.level
  )

  return match ? match.title : 'Novice'
}
