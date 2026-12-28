import { useState } from 'react'

import '../habits/HabitModal.css'

import { useT } from '../../context/GameContext'
import { useEscapeKey } from '../../hooks/useEscapeKey'
import { MAX_PRICE } from '../../utils/shop'


const icons = [
  '🎁', '📺', '🍕', '☕', '🍫', '🎮',
  '😴', '🎬', '🛍️', '🏏', '🎧', '✈️',
]


function RewardModal({ reward = null, onSave, onClose }) {
  const t = useT()

  useEscapeKey(onClose)

  const [title, setTitle] = useState(reward ? t(reward.title) : '')
  const [icon, setIcon] = useState(reward?.icon ?? icons[0])
  const [price, setPrice] = useState(String(reward?.price ?? 100))
  const [error, setError] = useState('')


  const handleSubmit = (event) => {
    event.preventDefault()

    const cleanTitle = title.trim()
    const amount = Number(price)

    if (cleanTitle.length < 2) {
      setError(t('Reward name needs at least 2 letters.'))
      return
    }

    if (
      !Number.isInteger(amount) ||
      amount < 1 ||
      amount > MAX_PRICE
    ) {
      setError(
        t('Choose a price between {min} and {max}.', {
          min: 1,
          max: MAX_PRICE,
        })
      )
      return
    }

    onSave({
      id: reward?.id ?? 'reward-' + Date.now(),
      icon,
      title: cleanTitle,
      price: amount,
    })

    onClose()
  }


  return (
    <div
      className="habit-modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <div
        className="habit-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="reward-modal-title"
      >
        <div className="habit-modal-header">
          <div>
            <h2 id="reward-modal-title">
              {t(reward ? 'Edit Reward' : 'New Reward')}
            </h2>

            <p>
              {t('Something you enjoy, paid for with quest gold.')}
            </p>
          </div>

          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label={t('Close')}
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="reward-title">{t('Reward Name')}</label>

            <input
              id="reward-title"
              type="text"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value)
                setError('')
              }}
              placeholder={t('e.g. Go out for coffee')}
              maxLength={60}
              autoFocus
            />
          </div>

          <div className="form-group">
            <label htmlFor="reward-price">{t('Price in gold')}</label>

            <input
              id="reward-price"
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_PRICE}
              value={price}
              onChange={(event) => {
                setPrice(event.target.value)
                setError('')
              }}
            />
          </div>

          <div className="form-group">
            <span className="form-label">{t('Choose Icon')}</span>

            <div className="icon-picker">
              {icons.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={
                    'icon-option' +
                    (icon === item ? ' selected' : '')
                  }
                  aria-pressed={icon === item}
                  onClick={() => setIcon(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p className="form-error" role="alert">
              ⚠️ {error}
            </p>
          )}

          <div className="habit-modal-actions">
            <button
              type="button"
              className="modal-secondary"
              onClick={onClose}
            >
              {t('Cancel')}
            </button>

            <button type="submit" className="modal-primary">
              {t('💾 Save Reward')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}


export default RewardModal
