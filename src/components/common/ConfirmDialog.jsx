import './ConfirmDialog.css'

import { useT } from '../../context/GameContext'
import { useEscapeKey } from '../../hooks/useEscapeKey'


function ConfirmDialog({
  icon = '⚠️',
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
}) {
  const t = useT()

  useEscapeKey(onCancel)


  return (
    <div
      className="confirm-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onCancel()
        }
      }}
    >
      <div
        className="confirm-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-message"
      >
        <div className="confirm-icon">{icon}</div>

        <h2 id="confirm-title">{title}</h2>

        <p id="confirm-message">{message}</p>

        <div className="confirm-actions">
          <button
            type="button"
            className="confirm-cancel"
            onClick={onCancel}
            autoFocus
          >
            {t('Cancel')}
          </button>

          <button
            type="button"
            className="confirm-danger"
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}


export default ConfirmDialog
