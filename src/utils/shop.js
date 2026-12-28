/*
=========================================
SHOP

What gold can buy: the player's own
rewards, streak freezes, and looks.
=========================================
*/

export const FREEZE_PRICE = 150
export const MAX_FREEZES = 2
export const MAX_PRICE = 100000

export const DEFAULT_REWARDS = [
  {
    id: 'reward-1',
    icon: '📺',
    title: 'Watch one episode',
    price: 50,
    timesBought: 0,
  },
  {
    id: 'reward-2',
    icon: '😴',
    title: 'One lazy hour, no guilt',
    price: 100,
    timesBought: 0,
  },
  {
    id: 'reward-3',
    icon: '🍕',
    title: 'Order your favourite food',
    price: 300,
    timesBought: 0,
  },
]


/*
Looks open by level or by gold. The first
of each list is free.
*/

export const AVATARS = [
  { id: 'mage', icon: '🧙' },
  { id: 'elf', icon: '🧝', level: 2 },
  { id: 'ninja', icon: '🥷', level: 4 },
  { id: 'hero', icon: '🦸', level: 7 },
  { id: 'king', icon: '🤴', level: 12 },
  { id: 'fox', icon: '🦊', price: 100 },
  { id: 'robot', icon: '🤖', price: 200 },
  { id: 'dragon', icon: '🐉', price: 500 },
]

export const THEMES = [
  { id: 'purple', name: 'Purple', colors: ['#8b4dff', '#22d3ee'] },
  { id: 'ocean', name: 'Ocean', level: 3, colors: ['#2f7bff', '#2ee6c8'] },
  { id: 'rose', name: 'Rose', level: 6, colors: ['#f0468a', '#ffb36b'] },
  { id: 'forest', name: 'Forest', price: 150, colors: ['#1fa463', '#c3e64b'] },
  { id: 'sunset', name: 'Sunset', price: 250, colors: ['#ee5a24', '#ffd45a'] },
]


export function getItem(kind, id) {
  const items = kind === 'avatar' ? AVATARS : THEMES

  return items.find((item) => item.id === id) ?? null
}


export function isUnlocked(game, kind, item) {
  if (item.price) {
    return game.ownedItems.includes(kind + ':' + item.id)
  }

  return game.level >= (item.level ?? 1)
}


export function getAvatarIcon(game) {
  return (getItem('avatar', game.avatar) ?? AVATARS[0]).icon
}


/*
=========================================
BUYING

Each returns the same game when the
player cannot pay, or already has it.
=========================================
*/

export function buyReward(game, rewardId) {
  const reward = game.rewards.find((item) => item.id === rewardId)

  if (!reward || game.gold < reward.price) {
    return game
  }

  return {
    ...game,
    gold: game.gold - reward.price,
    rewards: game.rewards.map((item) =>
      item.id === rewardId
        ? { ...item, timesBought: item.timesBought + 1 }
        : item
    ),
  }
}


export function buyFreeze(game) {
  if (
    game.gold < FREEZE_PRICE ||
    game.streakFreezes >= MAX_FREEZES
  ) {
    return game
  }

  return {
    ...game,
    gold: game.gold - FREEZE_PRICE,
    streakFreezes: game.streakFreezes + 1,
  }
}


/* Uses the look, and pays for it first when needed. */

export function chooseItem(game, kind, id) {
  const item = getItem(kind, id)

  if (!item || game[kind] === id) {
    return game
  }

  if (isUnlocked(game, kind, item)) {
    return { ...game, [kind]: id }
  }

  if (!item.price || game.gold < item.price) {
    return game
  }

  return {
    ...game,
    gold: game.gold - item.price,
    ownedItems: [...game.ownedItems, kind + ':' + id],
    [kind]: id,
  }
}
