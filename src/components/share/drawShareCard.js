import { getItem, getAvatarIcon } from '../../utils/shop'
import { getLevelTitle } from '../../utils/xp'
import { ACHIEVEMENTS } from '../../utils/achievements'


export const CARD_WIDTH = 1080
export const CARD_HEIGHT = 1920

const FONT = 'Inter, "Noto Sans Devanagari", sans-serif'


/*
=========================================
SHARE CARD

Draws the player's progress as an image in
Instagram Story size. The top and bottom
250px stay empty, because Instagram puts
its own buttons there.
=========================================
*/

export function drawShareCard(canvas, game, t) {
  const context = canvas.getContext('2d')
  const center = CARD_WIDTH / 2
  const [color, accent] = getItem('theme', game.theme).colors


  const text = (value, x, y, size, options = {}) => {
    const { weight = 800, fill = '#ffffff', maxWidth = 900 } = options

    context.fillStyle = fill
    context.font = weight + ' ' + size + 'px ' + FONT

    const width = context.measureText(value).width

    if (width > maxWidth) {
      const smaller = Math.floor((size * maxWidth) / width)

      context.font = weight + ' ' + smaller + 'px ' + FONT
    }

    context.fillText(value, x, y)
  }

  const box = (x, y, width, height, radius, fill) => {
    context.beginPath()
    context.roundRect(x, y, width, height, radius)
    context.fillStyle = fill
    context.fill()
  }


  canvas.width = CARD_WIDTH
  canvas.height = CARD_HEIGHT
  context.textAlign = 'center'
  context.textBaseline = 'middle'

  context.fillStyle = '#070b1c'
  context.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT)

  const glow = context.createRadialGradient(
    center, 560, 60, center, 560, 900
  )

  glow.addColorStop(0, color + '88')
  glow.addColorStop(1, color + '00')
  context.fillStyle = glow
  context.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT)


  text('HabitQuest', center, 300, 52)

  context.beginPath()
  context.arc(center, 560, 172, 0, Math.PI * 2)
  context.fillStyle = 'rgba(7, 11, 28, 0.55)'
  context.fill()
  context.lineWidth = 10
  context.strokeStyle = '#f5b82e'
  context.stroke()
  text(getAvatarIcon(game), center, 572, 200)

  text(game.playerName, center, 818, 84)
  text(
    t('Level {n}', { n: game.level }) + ' • ' +
      t(getLevelTitle(game.level)),
    center, 906, 44, { weight: 600, fill: '#ffd45a' }
  )


  box(90, 990, 900, 300, 48, 'rgba(255, 255, 255, 0.09)')
  text('🔥 ' + game.currentStreak, center, 1110, 150)
  text(t('day streak'), center, 1230, 46, {
    weight: 600, fill: '#d5dcf0',
  })


  const stats = [
    [game.bestStreak, t('Best Streak')],
    [game.history.length, t('Quests done')],
    [game.bossesDefeated, t('Bosses beaten')],
  ]

  stats.forEach(([value, label], index) => {
    const x = 90 + index * 310

    box(x, 1320, 280, 190, 36, 'rgba(255, 255, 255, 0.07)')
    text(String(value), x + 140, 1393, 72, { maxWidth: 240 })
    text(label, x + 140, 1464, 30, {
      weight: 600, fill: '#aeb8d4', maxWidth: 250,
    })
  })


  const badges = ACHIEVEMENTS.filter((achievement) =>
    game.unlockedAchievements.includes(achievement.id)
  )
    .slice(-6)
    .map((achievement) => achievement.icon)

  if (badges.length > 0) {
    text(badges.join('  '), center, 1578, 60)
  }

  text(window.location.host, center, 1652, 36, {
    weight: 600, fill: accent,
  })
}
