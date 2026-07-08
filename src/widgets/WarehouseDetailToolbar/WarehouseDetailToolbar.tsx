import { useState } from 'react'

import fabBg from '@assets/icons/icon-fab-bg.svg'
import downloadIcon from '@assets/icons/icon-download.svg'
import downloadDarkIcon from '@assets/icons/icon-download-dark.svg'
import {
  BottomToolbar,
  BottomToolbarButton,
  BottomToolbarFab,
} from '@/shared/ui/BottomToolbar'
import { ModularPanel, ModularPanelItem } from '@/shared/ui/ModularPanel'

interface WarehouseDetailToolbarProps {
  onEdit: () => void
  onExportExcel?: () => void
  onExportBackup?: () => void
}

export function WarehouseDetailToolbar({
  onEdit,
  onExportExcel,
  onExportBackup,
}: WarehouseDetailToolbarProps) {
  const [exportOpen, setExportOpen] = useState(false)

  const closePanel = () => setExportOpen(false)

  const handleExportExcel = () => {
    closePanel()
    onExportExcel?.()
  }

  const handleExportBackup = () => {
    closePanel()
    onExportBackup?.()
  }

  return (
    <BottomToolbar>
      <ModularPanel open={exportOpen} onClose={closePanel} align="right">
        <ModularPanelItem
          icon={<img src={downloadDarkIcon} alt="" className="h-6 w-6" aria-hidden />}
          label="Скачать Excel"
          onClick={handleExportExcel}
        />
        <ModularPanelItem
          icon={<img src={downloadDarkIcon} alt="" className="h-6 w-6" aria-hidden />}
          label="Скачать backup"
          onClick={handleExportBackup}
        />
      </ModularPanel>

      <BottomToolbarButton onClick={onEdit}>Редактировать</BottomToolbarButton>

      <BottomToolbarFab
        onClick={() => setExportOpen((open) => !open)}
        aria-label="Экспорт"
        aria-expanded={exportOpen}
        backgroundIcon={fabBg}
        icon={downloadIcon}
      />
    </BottomToolbar>
  )
}
