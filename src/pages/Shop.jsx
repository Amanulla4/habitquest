import { useCallback, useState } from 'react'

import './Quests.css'
import './Settings.css'
import './Shop.css'

import ConfirmDialog from '../components/common/ConfirmDialog'
import RewardModal from '../components/shop/RewardModal'

import { useGame } from '../context/GameContext'

import {
  AVATARS,
  FREEZE_PRICE,
  MAX_FREEZES,
  THEMES,
  isUnlocked,
} from '../utils/shop'


function BuyButton({ price, onClick, label }) {
  const { game, t } = useGame()
  const missing = price - game.gold

  return (
    <button
      type="button"
      className="buy-button"
      disabled={missing > 0}
      onClick={onClick}
      aria-label={label}
    >
      {missing > 0
        ? t('{n} more 🪙', { n: missing })
        : t('Buy')}
    </button>
  )
}


function LookGrid({ kind, items }) {
  const { game, t, chooseItem } = useGame()

  return (
    <div className="look-grid">
      {items.map((item) => {
        const isUsed = game[kind] === item.id
        const isOpen = isUnlocked(game, kind, item)

        const status = isUsed
          ? t('In use')
          : isOpen
            ? t('Use')
            : item.price
              ? item.price + ' 🪙'
              : t('Level {n}', { n: item.level })

        return (
          <button
            key={item.id}
            type="button"
            className={
              'look' +
              (isUsed ? ' used' : '') +
              (isOpen ? '' : ' locked')
            }
            aria-pressed={isUsed}
            aria-label={(item.name ? t(item.name) : item.icon) + ', ' + status}
            disabled={
              !isOpen && !(item.price && game.gold >= item.price)
            }
            onClick={() => chooseItem(kind, item.id)}
          >
            {item.colors ? (
              <i
                style={{
                  background:
                    'linear-gradient(135deg, ' +
                    item.colors.join(', ') + ')',
                }}
              />
            ) : (
              <span>{item.icon}</span>
            )}

            {item.name && <strong>{t(item.name)}</strong>}

            <small>{status}</small>
          </button>
        )
      })}
    </div>
  )
}


function Shop() {
  const {
    game,
    t,
    saveReward,
    deleteReward,
    buyReward,
    buyFreeze,
  } = useGame()

  const [open, setOpen] = useState(null)
  const close = useCallback(() => setOpen(null), [])


  return (
    <div className="shop-page">

      <div className="page-header">
        <div>
          <p className="eyebrow">{t('SPEND YOUR GOLD')}</p>
          <h1>{t('Shop')}</h1>
          <p className="page-subtitle">
            {t('You earned it. Now enjoy it.')}
          </p>
        </div>

        <div className="shop-gold">🪙 {game.gold}</div>
      </div>


      <section>
        <div className="shop-heading">
          <h2>{t('My rewards')}</h2>

          <button
            type="button"
            className="secondary-button"
            onClick={() => setOpen({ type: 'edit' })}
          >
            {t('+ New Reward')}
          </button>
        </div>

        {game.rewards.length === 0 && (
          <p className="shop-empty">
            {t('Add something you enjoy and give it a price.')}
          </p>
        )}

        <div className="shop-list">
          {game.rewards.map((reward) => (
            <article key={reward.id} className="shop-item">
              <div className="shop-icon">{reward.icon}</div>

              <div className="shop-info">
                <strong>{t(reward.title)}</strong>
                <span>
                  {reward.price} 🪙
                  {reward.timesBought > 0 &&
                    ' · ' +
                      t('Bought {n}×', { n: reward.timesBought })}
                </span>
              </div>

              <button
                type="button"
                className="quest-edit"
                onClick={() => setOpen({ type: 'edit', reward })}
                aria-label={t('Edit {title}', {
                  title: { t: reward.title },
                })}
              >
                ✏️
              </button>

              <button
                type="button"
                className="quest-delete"
                onClick={() => setOpen({ type: 'delete', reward })}
                aria-label={t('Delete {title}', {
                  title: { t: reward.title },
                })}
              >
                🗑️
              </button>

              <BuyButton
                price={reward.price}
                onClick={() => buyReward(reward.id)}
                label={t('Buy {title}', {
                  title: { t: reward.title },
                })}
              />
            </article>
          ))}
        </div>
      </section>


      <section>
        <div className="shop-heading">
          <h2>{t('Power-ups')}</h2>
        </div>

        <article className="shop-item freeze">
          <div className="shop-icon">❄️</div>

          <div className="shop-info">
            <strong>{t('Streak freeze')}</strong>
            <span>
              {t('Saves your streak when you miss a day. Used by itself.')}
            </span>
            <span>
              {FREEZE_PRICE} 🪙 ·{' '}
              {t('You have {n} of {max}', {
                n: game.streakFreezes,
                max: MAX_FREEZES,
              })}
            </span>
          </div>

          {game.streakFreezes >= MAX_FREEZES ? (
            <span className="shop-full">{t('Full')}</span>
          ) : (
            <BuyButton
              price={FREEZE_PRICE}
              onClick={buyFreeze}
              label={t('Buy {title}', {
                title: { t: 'Streak freeze' },
              })}
            />
          )}
        </article>
      </section>


      <section>
        <div className="shop-heading">
          <h2>{t('Characters')}</h2>
        </div>

        <LookGrid kind="avatar" items={AVATARS} />
      </section>


      <section>
        <div className="shop-heading">
          <h2>{t('Colours')}</h2>
        </div>

        <LookGrid kind="theme" items={THEMES} />
      </section>


      {open?.type === 'edit' && (
        <RewardModal
          reward={open.reward}
          onSave={saveReward}
          onClose={close}
        />
      )}

      {open?.type === 'delete' && (
        <ConfirmDialog
          icon="🗑️"
          title={t('Delete "{title}"?', {
            title: { t: open.reward.title },
          })}
          message={t('It is removed from your shop.')}
          confirmLabel={t('Delete')}
          onCancel={close}
          onConfirm={() => {
            deleteReward(open.reward.id)
            close()
          }}
        />
      )}

    </div>
  )
}


export default Shop
