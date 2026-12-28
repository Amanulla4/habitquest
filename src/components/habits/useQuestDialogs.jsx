import { useCallback, useState } from 'react'

import ConfirmDialog from '../common/ConfirmDialog'
import HabitModal from './HabitModal'

import { useGame } from '../../context/GameContext'


/*
=========================================
QUEST DIALOGS

Create, edit and delete dialogs shared by
the dashboard and the quests page. Render
the returned dialogs once in the page.
=========================================
*/

export function useQuestDialogs() {
  const { t, createQuest, updateQuest, deleteQuest } = useGame()

  const [open, setOpen] = useState(null)

  const close = useCallback(() => setOpen(null), [])

  let dialogs = null

  if (open?.type === 'delete') {
    dialogs = (
      <ConfirmDialog
        icon="🗑️"
        title={t('Delete "{title}"?', {
          title: { t: open.quest.title },
        })}
        message={t(
          'The quest is removed. XP, gold and history you already earned stay.'
        )}
        confirmLabel={t('Delete')}
        onCancel={close}
        onConfirm={() => {
          deleteQuest(open.quest.id)
          close()
        }}
      />
    )
  } else if (open) {
    dialogs = (
      <HabitModal
        editingHabit={open.quest ?? null}
        onClose={close}
        onCreate={createQuest}
        onUpdate={updateQuest}
      />
    )
  }

  return {
    openCreate: () => setOpen({ type: 'create' }),
    openEdit: (quest) => setOpen({ type: 'edit', quest }),
    openDelete: (quest) => setOpen({ type: 'delete', quest }),
    dialogs,
  }
}
