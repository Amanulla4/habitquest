import { useEffect, useRef, useState } from 'react'

import '../habits/HabitModal.css'
import './ShareCard.css'

import { useGame } from '../../context/GameContext'
import { useEscapeKey } from '../../hooks/useEscapeKey'
import { drawShareCard } from './drawShareCard'


const FILE_NAME = 'habitquest.png'


function ShareCard({ onClose }) {
  const { game, t } = useGame()
  const canvasRef = useRef(null)
  const [file, setFile] = useState(null)

  useEscapeKey(onClose)


  /*
  The file is made before the tap: phones
  only open the share menu straight from it.
  */

  useEffect(() => {
    let isOpen = true

    const draw = () => {
      if (!isOpen) {
        return
      }

      drawShareCard(canvasRef.current, game, t)

      canvasRef.current.toBlob((blob) => {
        if (isOpen && blob) {
          setFile(
            new File([blob], FILE_NAME, { type: 'image/png' })
          )
        }
      }, 'image/png')
    }

    document.fonts.ready.then(draw)

    return () => {
      isOpen = false
    }
  }, [game, t])


  const canShare =
    Boolean(file) &&
    Boolean(navigator.canShare?.({ files: [file] }))


  const handleShare = async () => {
    try {
      await navigator.share({ files: [file] })
    } catch (error) {
      if (error.name !== 'AbortError') {
        handleDownload()
      }
    }
  }


  const handleDownload = () => {
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')

    link.href = url
    link.download = FILE_NAME
    link.click()

    setTimeout(() => URL.revokeObjectURL(url), 1000)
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
        className="habit-modal share-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-title"
      >
        <div className="habit-modal-header">
          <h2 id="share-title">{t('Share your progress')}</h2>

          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label={t('Close')}
          >
            ×
          </button>
        </div>

        <canvas
          ref={canvasRef}
          role="img"
          aria-label={t('Your progress card')}
        />

        <div className="share-actions">
          <button
            type="button"
            className="modal-secondary"
            disabled={!file}
            onClick={handleDownload}
          >
            {t('⬇️ Save image')}
          </button>

          {canShare && (
            <button
              type="button"
              className="modal-primary"
              onClick={handleShare}
            >
              {t('📤 Share')}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}


export default ShareCard
