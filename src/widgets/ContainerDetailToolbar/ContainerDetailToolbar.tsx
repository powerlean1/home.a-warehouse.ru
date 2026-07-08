import { useState } from 'react'

import fabBg from '@assets/icons/icon-fab-bg.svg'
import addCellIcon from '@assets/icons/icon-add-cell.svg'
import addItemIcon from '@assets/icons/icon-add-item.svg'
import plusIcon from '@assets/icons/icon-plus-add.svg'
import {
  BottomToolbar,
  BottomToolbarButton,
  BottomToolbarFab,
} from '@/shared/ui/BottomToolbar'
import { ModularPanel, ModularPanelItem } from '@/shared/ui/ModularPanel'

interface ContainerDetailToolbarProps {
  onEdit: () => void
  onAddItem: () => void
  onAddCell?: () => void
  showAddCell?: boolean
}

export function ContainerDetailToolbar({
  onEdit,
  onAddItem,
  onAddCell,
  showAddCell = false,
}: ContainerDetailToolbarProps) {
  const [addOpen, setAddOpen] = useState(false)

  const closePanel = () => setAddOpen(false)

  const handleAddItem = () => {
    closePanel()
    onAddItem()
  }

  const handleAddCell = () => {
    closePanel()
    onAddCell?.()
  }

  return (
    <BottomToolbar>
      <ModularPanel open={addOpen} onClose={closePanel} align="right">
        <ModularPanelItem
          icon={<img src={addItemIcon} alt="" className="h-6 w-6" aria-hidden />}
          label="Добавить товар"
          onClick={handleAddItem}
        />
        {showAddCell && onAddCell && (
          <ModularPanelItem
            icon={<img src={addCellIcon} alt="" className="h-6 w-6" aria-hidden />}
            label="Добавить ячейку"
            onClick={handleAddCell}
          />
        )}
      </ModularPanel>

      <BottomToolbarButton onClick={onEdit}>Редактировать</BottomToolbarButton>

      <BottomToolbarFab
        onClick={() => setAddOpen((open) => !open)}
        aria-label="Добавить"
        aria-expanded={addOpen}
        backgroundIcon={fabBg}
        icon={plusIcon}
      />
    </BottomToolbar>
  )
}
