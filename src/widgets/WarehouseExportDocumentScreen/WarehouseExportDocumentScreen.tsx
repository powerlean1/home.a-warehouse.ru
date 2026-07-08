import {

  forwardRef,

  useEffect,

  useImperativeHandle,

  useLayoutEffect,

  useRef,

  useState,

} from 'react'

import { createPortal } from 'react-dom'



import arrowLeftIcon from '@assets/icons/icon-arrow-left.svg'
import chevronIcon from '@assets/icons/icon-select-chevron.svg'
import removeIcon from '@assets/icons/icon-remove-toolbar.svg'

import { cn } from '@/shared/lib/cn'



import {
  BASE_EXPORT_COLUMNS,
  DEFAULT_EXPORT_TEMPLATE_ID,
  cloneColumns,
  columnsEqual,
  deleteExportTemplate,
  getActiveTemplateId,
  getParameterColumns,
  getStandardTemplate,
  listExportTemplates,
  paramColumnId,
  resolveActiveTemplate,
  saveExportTemplate,
  setActiveTemplateId,
  updateExportTemplate,
  type ExportColumn,
  type ExportTemplate,
} from '@/features/export-template'



interface WarehouseExportDocumentScreenProps {
  warehouseId: string
  onClose: () => void
  title?: string
  showTemplates?: boolean
  editMode?: boolean
  removeMode?: boolean
}

export interface WarehouseExportDocumentScreenHandle {
  addColumn: () => void
  saveTemplate: () => void
  deleteTemplate: () => void
  getColumns: () => ExportColumn[]
}



interface ExportColumnRowProps {

  index: number

  column: ExportColumn

  editMode: boolean

  removeMode: boolean

  canReorder: boolean

  canRemove: boolean

  isEditing: boolean

  isDragging: boolean

  isDropTarget: boolean

  onLabelChange: (label: string) => void

  onStartEdit: () => void

  onFinishEdit: () => void

  onRemove: () => void

  onPointerDown: (index: number) => void

  onPointerEnter: (index: number) => void

  onPointerUp: () => void

  showReorderFeedback: boolean

}



function ExportColumnRow({

  index,

  column,

  editMode,

  removeMode,

  canReorder,

  canRemove,

  isEditing,

  isDragging,

  isDropTarget,

  onLabelChange,

  onStartEdit,

  onFinishEdit,

  onRemove,

  onPointerDown,

  onPointerEnter,

  onPointerUp,

  showReorderFeedback,

}: ExportColumnRowProps) {

  const inputRef = useRef<HTMLInputElement>(null)



  useEffect(() => {

    if (!isEditing) return

    inputRef.current?.focus()

    inputRef.current?.select()

  }, [isEditing])



  const handleBlur = () => {

    const trimmed = column.label.trim()

    if (!trimmed) {

      onLabelChange(BASE_EXPORT_COLUMNS.find((item) => item.id === column.id)?.label ?? column.label)

    } else if (trimmed !== column.label) {

      onLabelChange(trimmed)

    }

    onFinishEdit()

  }



  return (

    <div

      data-export-row

      data-export-index={index}

      draggable={canReorder}

      onDragStart={(event) => {

        if (editMode && (event.target as HTMLElement).closest('button, input')) {

          event.preventDefault()

          return

        }

        onPointerDown(index)

      }}

      onDragEnter={() => onPointerEnter(index)}

      onDragOver={(event) => {

        if (canReorder) event.preventDefault()

      }}

      onDrop={(event) => {

        event.preventDefault()

        onPointerUp()

      }}

      onDragEnd={onPointerUp}

      onTouchStart={(event) => {

        if (!canReorder) return

        if ((event.target as HTMLElement).closest('button, input')) return

        onPointerDown(index)

      }}

      onTouchMove={(event) => {

        if (!canReorder) return

        const touch = event.touches[0]

        const target = document.elementFromPoint(touch.clientX, touch.clientY)

        const row = target?.closest('[data-export-row]')

        const overIndex = row ? Number(row.getAttribute('data-export-index')) : NaN

        if (!Number.isNaN(overIndex)) {

          onPointerEnter(overIndex)

        }

      }}

      onTouchEnd={onPointerUp}

      onTouchCancel={onPointerUp}

      className={cn(

        'relative flex h-[62px] w-full select-none items-center rounded-[30px] border border-[#dadada] bg-white px-6 shadow-[0_0_2px_rgba(0,0,0,0.05)] touch-manipulation',

        showReorderFeedback &&
          'animate-shake cursor-grab border-[#c8c8c8] bg-surface-muted active:cursor-grabbing',

        canReorder && !showReorderFeedback && 'cursor-grab active:cursor-grabbing',

        isDragging && 'animate-none opacity-50',

        isDropTarget && canReorder && 'border-[#b0b0b0] ring-2 ring-[#d8d8d8]',

        editMode && isEditing && 'ring-2 ring-primary/20',

      )}

      style={showReorderFeedback && !isDragging ? { animationDelay: `${index * 0.12}s` } : undefined}

    >

      <span className="w-8 shrink-0 text-center text-[20px] font-medium leading-normal text-accent-dark">

        {index + 1}

      </span>



      {editMode && isEditing ? (

        <input

          ref={inputRef}

          type="text"

          value={column.label}

          placeholder="Название колонки"

          onChange={(event) => onLabelChange(event.target.value)}

          onBlur={handleBlur}

          onKeyDown={(event) => {

            if (event.key === 'Enter') {

              event.currentTarget.blur()

            }

          }}

          className="min-w-0 flex-1 bg-transparent px-2 text-center text-[20px] font-medium leading-normal text-accent-dark outline-none"

        />

      ) : editMode ? (

        <button

          type="button"

          onClick={onStartEdit}

          className="min-w-0 flex-1 cursor-text truncate px-2 text-center text-[20px] font-medium leading-normal text-accent-dark"

        >

          {column.label}

        </button>

      ) : (

        <span className="min-w-0 flex-1 truncate px-2 text-center text-[20px] font-medium leading-normal text-accent-dark">

          {column.label}

        </span>

      )}



      {removeMode ? (

        <button

          type="button"

          onClick={onRemove}

          disabled={!canRemove}

          aria-label={`Удалить колонку «${column.label}»`}

          className="absolute right-4 top-1/2 flex h-8 w-8 -translate-y-1/2 shrink-0 items-center justify-center active:scale-95 transition-transform disabled:opacity-30"

        >

          <img src={removeIcon} alt="" className="h-5 w-5" aria-hidden />

        </button>

      ) : (

        <span className="w-8 shrink-0" aria-hidden />

      )}

    </div>

  )

}



const TEMPLATES_DROPDOWN_MAX_HEIGHT = 248

function useTemplatesDropdownPlacement(

  open: boolean,

  triggerRef: React.RefObject<HTMLButtonElement | null>,

) {

  const [placement, setPlacement] = useState<{
    top: number
    left: number
    width: number
    maxHeight: number
  } | null>(null)



  useLayoutEffect(() => {

    if (!open || !triggerRef.current) {

      setPlacement(null)

      return

    }



    const updatePlacement = () => {
      const rect = triggerRef.current!.getBoundingClientRect()
      const spaceBelow = window.innerHeight - rect.bottom - 16
      const maxHeight = Math.min(TEMPLATES_DROPDOWN_MAX_HEIGHT, Math.max(spaceBelow, 120))

      setPlacement({
        top: rect.bottom + 4,
        left: rect.left,
        width: rect.width,
        maxHeight,
      })
    }



    updatePlacement()

    window.addEventListener('resize', updatePlacement)

    window.addEventListener('scroll', updatePlacement, true)



    return () => {

      window.removeEventListener('resize', updatePlacement)

      window.removeEventListener('scroll', updatePlacement, true)

    }

  }, [open, triggerRef])



  return placement

}



export const WarehouseExportDocumentScreen = forwardRef<

  WarehouseExportDocumentScreenHandle,

  WarehouseExportDocumentScreenProps

>(function WarehouseExportDocumentScreen(
  {
    warehouseId,
    onClose,
    title = 'Экспорт документа',
    showTemplates = true,
    editMode = false,
    removeMode = false,
  },
  ref,
) {
  const [columns, setColumns] = useState<ExportColumn[]>(() =>
    cloneColumns(resolveActiveTemplate(warehouseId).columns),
  )
  const [templates, setTemplates] = useState<ExportTemplate[]>(() =>
    listExportTemplates(warehouseId),
  )
  const [activeTemplateId, setActiveTemplateIdState] = useState(() =>
    getActiveTemplateId(warehouseId),
  )

  const [templatesOpen, setTemplatesOpen] = useState(false)

  const [editingColumnId, setEditingColumnId] = useState<string | null>(null)

  const [dragIndex, setDragIndex] = useState<number | null>(null)

  const [overIndex, setOverIndex] = useState<number | null>(null)

  const dragIndexRef = useRef<number | null>(null)

  const overIndexRef = useRef<number | null>(null)

  const editingColumnIdRef = useRef<string | null>(null)

  const templatesTriggerRef = useRef<HTMLButtonElement>(null)

  const templatesDropdownRef = useRef<HTMLDivElement>(null)

  const templatesPlacement = useTemplatesDropdownPlacement(templatesOpen, templatesTriggerRef)



  const activeTemplate =
    templates.find((template) => template.id === activeTemplateId) ??
    getStandardTemplate(warehouseId)

  useEffect(() => {
    const template = resolveActiveTemplate(warehouseId)
    setColumns(cloneColumns(template.columns))
    setActiveTemplateIdState(getActiveTemplateId(warehouseId))
    setTemplates(listExportTemplates(warehouseId))
  }, [warehouseId])



  const canReorder = editingColumnId === null && !removeMode
  const showReorderFeedback = canReorder && editMode



  useEffect(() => {

    editingColumnIdRef.current = editingColumnId

  }, [editingColumnId])



  useEffect(() => {

    if (!editMode || removeMode) {

      setEditingColumnId(null)

    }

  }, [editMode, removeMode])



  useEffect(() => {

    if (!templatesOpen) return



    const handlePointerDown = (event: MouseEvent | TouchEvent) => {

      const target = event.target as Node

      if (templatesTriggerRef.current?.contains(target)) return

      if (templatesDropdownRef.current?.contains(target)) return

      setTemplatesOpen(false)

    }



    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setTemplatesOpen(false)
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('touchstart', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('touchstart', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [templatesOpen])



  const reorderColumns = (fromIndex: number, toIndex: number) => {

    if (fromIndex === toIndex) return

    setColumns((items) => {

      const next = [...items]

      const [moved] = next.splice(fromIndex, 1)

      next.splice(toIndex, 0, moved)

      return next

    })

  }



  const handlePointerDown = (index: number) => {

    if (editingColumnIdRef.current !== null) return

    dragIndexRef.current = index

    setDragIndex(index)

  }



  const handlePointerEnter = (index: number) => {

    if (editingColumnIdRef.current !== null || dragIndexRef.current === null) return

    overIndexRef.current = index

    setOverIndex(index)

  }



  const handlePointerUp = () => {

    const fromIndex = dragIndexRef.current

    const toIndex = overIndexRef.current

    if (fromIndex !== null && toIndex !== null) {

      reorderColumns(fromIndex, toIndex)

    }

    dragIndexRef.current = null

    overIndexRef.current = null

    setDragIndex(null)

    setOverIndex(null)

  }



  const updateColumnLabel = (columnId: string, label: string) => {

    setColumns((items) =>

      items.map((item) => (item.id === columnId ? { ...item, label } : item)),

    )

  }



  const deleteColumn = (columnId: string) => {

    setColumns((items) => {

      if (items.length <= 1) return items

      return items.filter((item) => item.id !== columnId)

    })

  }



  const applyTemplate = (template: ExportTemplate) => {
    setColumns(cloneColumns(template.columns))
    setActiveTemplateIdState(template.id)
    setActiveTemplateId(warehouseId, template.id)
    setTemplatesOpen(false)
  }

  useImperativeHandle(ref, () => ({
    addColumn: () => {
      setColumns((items) => {
        const parameterCount = getParameterColumns(items).length
        if (parameterCount >= 3) return items

        return [
          ...items,
          {
            id: paramColumnId(parameterCount),
            label: `Параметр ${parameterCount + 1}`,
          },
        ]
      })
    },

    saveTemplate: () => {
      const standard = getStandardTemplate(warehouseId)

      if (activeTemplateId === DEFAULT_EXPORT_TEMPLATE_ID) {
        if (columnsEqual(columns, standard.columns)) return

        const saved = saveExportTemplate(columns)
        setActiveTemplateId(warehouseId, saved.id)
        setActiveTemplateIdState(saved.id)
        setTemplates(listExportTemplates(warehouseId))
        return
      }

      updateExportTemplate(activeTemplateId, columns)
      setTemplates(listExportTemplates(warehouseId))
    },

    deleteTemplate: () => {
      if (activeTemplateId === DEFAULT_EXPORT_TEMPLATE_ID) {
        applyTemplate(getStandardTemplate(warehouseId))
        return
      }

      deleteExportTemplate(activeTemplateId)
      setActiveTemplateId(warehouseId, DEFAULT_EXPORT_TEMPLATE_ID)
      setTemplates(listExportTemplates(warehouseId))
      applyTemplate(getStandardTemplate(warehouseId))
    },

    getColumns: () => cloneColumns(columns),
  }))



  return (

    <div className="flex flex-1 flex-col gap-6 animate-fade-in" data-node-id="242:97">

      <div className={cn('flex items-center gap-3', showTemplates && 'justify-between')}>
        <button
          type="button"
          onClick={onClose}
          aria-label="Вернуться назад"
          className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[30px] border border-border-soft bg-surface-muted shadow-[0_0_2px_rgba(0,0,0,0.05)] active:scale-[0.98] transition-transform"
          data-node-id="242:100"
        >
          <img src={arrowLeftIcon} alt="" className="h-4 w-4" aria-hidden />
        </button>

        {showTemplates && (
          <div className={cn('relative shrink-0', templatesOpen && 'z-50')}>
            <button
              ref={templatesTriggerRef}
              type="button"
              onClick={() => setTemplatesOpen((current) => !current)}
              aria-expanded={templatesOpen}
              aria-haspopup="listbox"
              className="flex h-[52px] w-[180px] items-center justify-between rounded-[30px] border border-[#f6f6f6] bg-surface-muted px-6 pr-5 shadow-[0_0_2px_rgba(0,0,0,0.05)] active:scale-[0.99] transition-transform"
              data-node-id="242:105"
            >
              <span
                className="truncate text-card-title font-medium leading-normal text-[rgba(44,44,44,0.6)]"
                data-node-id="242:106"
              >
                Шаблоны
              </span>
              <img
                src={chevronIcon}
                alt=""
                className={cn(
                  'pointer-events-none h-5 w-5 shrink-0 transition-transform',
                  templatesOpen && 'rotate-180',
                )}
                aria-hidden
              />
            </button>
          </div>
        )}
      </div>

      {showTemplates &&
        templatesOpen &&
        templatesPlacement &&
        createPortal(

          <div
            ref={templatesDropdownRef}
            role="listbox"
            style={{
              position: 'fixed',
              top: templatesPlacement.top,
              left: templatesPlacement.left,
              width: templatesPlacement.width,
              maxHeight: templatesPlacement.maxHeight,
            }}
            className="z-50 overflow-y-auto overscroll-contain rounded-[30px] border border-[#dadada] bg-white shadow-[0_4px_12px_rgba(0,0,0,0.12)]"
          >
            {templates.map((template) => {
              const isSelected = template.id === activeTemplateId

              return (
                <button
                  key={template.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => applyTemplate(template)}
                  className={cn(
                    'flex min-h-[62px] w-full items-center justify-center px-6 py-3 text-center text-[20px] font-medium leading-normal text-accent-dark active:bg-surface-muted/50 transition-colors',
                    isSelected && 'bg-surface-muted/30',
                  )}
                >
                  <span className="whitespace-normal break-words">{template.name}</span>
                </button>
              )
            })}
          </div>,

          document.body,

        )}



      <h1

        className="px-1 text-page-heading font-medium leading-normal text-accent-dark"

        data-node-id="242:110"

      >

        {title}

      </h1>



      <div className="flex flex-col gap-3">

        {columns.map((column, index) => (

          <ExportColumnRow

            key={column.id}

            index={index}

            column={column}

            editMode={editMode}

            removeMode={removeMode}

            canReorder={canReorder}

            canRemove={columns.length > 1}

            isEditing={editingColumnId === column.id}

            isDragging={dragIndex === index}

            isDropTarget={overIndex === index && dragIndex !== null && dragIndex !== index}

            onLabelChange={(label) => updateColumnLabel(column.id, label)}

            onStartEdit={() => setEditingColumnId(column.id)}

            onFinishEdit={() => setEditingColumnId(null)}

            onRemove={() => deleteColumn(column.id)}

            onPointerDown={handlePointerDown}

            onPointerEnter={handlePointerEnter}

            onPointerUp={handlePointerUp}

            showReorderFeedback={showReorderFeedback}

          />

        ))}

      </div>



      {showTemplates && activeTemplate.id !== DEFAULT_EXPORT_TEMPLATE_ID && (
        <p className="px-1 text-sm text-text-muted">Шаблон: {activeTemplate.name}</p>
      )}

    </div>

  )

})


