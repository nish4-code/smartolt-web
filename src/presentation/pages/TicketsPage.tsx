import * as React from 'react'
import {
  Activity,
  CalendarClock,
  Camera,
  CheckCircle2,
  ExternalLink,
  FileText,
  Kanban,
  List,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Plus,
  Search,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import type { FtthUseCases } from '@/core/application/outside-plant/ftthUseCases'
import type {
  CreateTicketPayload,
  ResolveTicketPayload,
  SupportTicket,
  TicketAssignee,
  TicketCategory,
  TicketMaterialItem,
  TicketPhoto,
  TicketPriority,
  TicketStatus,
  UpdateTicketPayload,
} from '@/core/domain/outside-plant/models'
import { compressFieldPhoto } from '@/infrastructure/media/imageCompressor'
import { Button } from '@/presentation/design-system/components/button'
import { Input } from '@/presentation/design-system/components/input'
import { TicketLocationPickerMap } from '@/presentation/features/tickets/TicketLocationPickerMap'
import { TicketReportModal } from '@/presentation/features/tickets/TicketReportModal'
import type { TicketDraftContext } from '@/presentation/features/tickets/TicketsPanel'
import type { MapDeepLinkTarget } from '@/presentation/navigation/useAppRouter'

interface TicketsPageProps {
  useCases: FtthUseCases
  tickets: SupportTicket[]
  assignees: TicketAssignee[]
  draft: TicketDraftContext | null
  isLoading: boolean
  isSaving: boolean
  onConsumeDraft: () => void
  onRefreshTickets: () => Promise<void>
  onCreateTicket: (payload: CreateTicketPayload) => Promise<SupportTicket | null>
  onUpdateTicket: (ticketId: string, payload: UpdateTicketPayload) => Promise<void>
  onResolveTicket: (
    ticketId: string,
    payload: ResolveTicketPayload,
  ) => Promise<SupportTicket | null>
  onOpenOnMap: (target: MapDeepLinkTarget) => void
}

const COLUMNS: {
  status: TicketStatus
  title: string
  dotClass: string
}[] = [
  { status: 'Abierto', title: 'Por atender', dotClass: 'bg-rose-500' },
  { status: 'EnProceso', title: 'En proceso', dotClass: 'bg-orange-500' },
  { status: 'Resuelto', title: 'Terminados', dotClass: 'bg-emerald-500' },
]

const OUTCOME_PRESETS = [
  'Servicio operativo y probado',
  'Instalación completada con éxito',
  'Requiere seguimiento técnico',
  'Pendiente acceso / reprogramado',
]

const MATERIAL_PRESETS: TicketMaterialItem[] = [
  { name: 'Cable drop 1H', quantity: 50, unit: 'm' },
  { name: 'Conector SC/APC', quantity: 2, unit: 'und' },
  { name: 'Roseta óptica', quantity: 1, unit: 'und' },
  { name: 'ONU / Router', quantity: 1, unit: 'und' },
  { name: 'Tensor / Herraje', quantity: 2, unit: 'und' },
  { name: 'Manga de empalme', quantity: 1, unit: 'und' },
]

function getPriorityStyle(priority: TicketPriority) {
  switch (priority) {
    case 'Critica':
      return { dot: 'bg-rose-500', text: 'text-rose-600 dark:text-rose-400', label: 'Crítica' }
    case 'Alta':
      return { dot: 'bg-orange-500', text: 'text-orange-600 dark:text-orange-400', label: 'Alta' }
    case 'Media':
      return { dot: 'bg-amber-400', text: 'text-muted-foreground', label: 'Media' }
    default:
      return { dot: 'bg-slate-400', text: 'text-muted-foreground', label: 'Baja' }
  }
}

function getCategoryLabel(category: TicketCategory) {
  switch (category) {
    case 'Averia':
      return 'Avería'
    case 'Instalacion':
      return 'Instalación'
    default:
      return 'Revisión'
  }
}

function getInitials(name: string | null): string {
  if (!name) {
    return '—'
  }
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase()
  }
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
}

function formatWhatsAppUrl(phone: string): string {
  const digits = phone.replace(/[^\d]/g, '')
  return `https://wa.me/${digits}`
}

function formatShortSchedule(iso: string | null): string | null {
  if (!iso) {
    return null
  }
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) {
    return null
  }
  return date.toLocaleString('es-PE', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function TicketsPage({
  useCases,
  tickets,
  assignees,
  draft,
  isLoading,
  isSaving,
  onConsumeDraft,
  onRefreshTickets,
  onCreateTicket,
  onUpdateTicket,
  onResolveTicket,
  onOpenOnMap,
}: TicketsPageProps) {
  const [viewMode, setViewMode] = React.useState<'kanban' | 'list'>('kanban')
  const [mobileColumn, setMobileColumn] = React.useState<TicketStatus>('Abierto')
  const [search, setSearch] = React.useState('')
  const [priorityFilter, setPriorityFilter] = React.useState<'ALL' | TicketPriority>('ALL')
  const [assigneeFilter, setAssigneeFilter] = React.useState<string>('ALL')

  const [draggedTicketId, setDraggedTicketId] = React.useState<string | null>(null)
  const [dragOverColumn, setDragOverColumn] = React.useState<TicketStatus | null>(null)

  const [selectedTicketId, setSelectedTicketId] = React.useState<string | null>(null)
  const [detailPhotos, setDetailPhotos] = React.useState<TicketPhoto[]>([])
  const [detailPhotoUrls, setDetailPhotoUrls] = React.useState<Record<string, string>>({})
  const [isUploadingDetailPhoto, setIsUploadingDetailPhoto] = React.useState(false)
  const detailPhotoInputRef = React.useRef<HTMLInputElement | null>(null)

  const [reportTicket, setReportTicket] = React.useState<SupportTicket | null>(null)

  const [showCreateModal, setShowCreateModal] = React.useState(false)
  const [showMapPicker, setShowMapPicker] = React.useState(false)
  const [title, setTitle] = React.useState('')
  const [description, setDescription] = React.useState('')
  const [category, setCategory] = React.useState<TicketCategory>('Averia')
  const [priority, setPriority] = React.useState<TicketPriority>('Media')
  const [assignedToUserId, setAssignedToUserId] = React.useState('')
  const [customerName, setCustomerName] = React.useState('')
  const [customerPhone, setCustomerPhone] = React.useState('')
  const [address, setAddress] = React.useState('')
  const [scheduledVisitLocal, setScheduledVisitLocal] = React.useState('')
  const [referenceLabel, setReferenceLabel] = React.useState('')
  const [pickedLat, setPickedLat] = React.useState<number | null>(null)
  const [pickedLng, setPickedLng] = React.useState<number | null>(null)
  const [createRefPhotos, setCreateRefPhotos] = React.useState<
    { file: File; previewUrl: string }[]
  >([])
  const createPhotoInputRef = React.useRef<HTMLInputElement | null>(null)
  const [draftMeta, setDraftMeta] = React.useState<TicketDraftContext | null>(null)

  const [resolvingTicket, setResolvingTicket] = React.useState<SupportTicket | null>(null)
  const [workOutcome, setWorkOutcome] = React.useState(OUTCOME_PRESETS[0])
  const [resolutionNote, setResolutionNote] = React.useState('')
  const [finalRxInput, setFinalRxInput] = React.useState('')
  const [materials, setMaterials] = React.useState<TicketMaterialItem[]>([])
  const [newMatName, setNewMatName] = React.useState('')
  const [newMatQty, setNewMatQty] = React.useState('1')
  const [newMatUnit, setNewMatUnit] = React.useState('und')
  const [pendingPhotos, setPendingPhotos] = React.useState<{ file: File; previewUrl: string }[]>([])
  const [isSubmittingClose, setIsSubmittingClose] = React.useState(false)
  const closePhotoInputRef = React.useRef<HTMLInputElement | null>(null)

  const selectedTicket = React.useMemo(
    () => tickets.find((t) => t.id === selectedTicketId) ?? null,
    [selectedTicketId, tickets],
  )

  React.useEffect(() => {
    if (!selectedTicketId) {
      setDetailPhotos([])
      setDetailPhotoUrls({})
      return
    }

    let active = true
    const createdUrls: string[] = []

    const load = async () => {
      try {
        const list = await useCases.listTicketPhotos(selectedTicketId)
        if (!active) {
          return
        }
        setDetailPhotos(list)
        const entries = await Promise.all(
          list.map(async (p) => {
            try {
              const url = await useCases.fetchTicketPhotoBlobUrl(p.id)
              createdUrls.push(url)
              return [p.id, url] as const
            } catch {
              return [p.id, ''] as const
            }
          }),
        )
        if (active) {
          setDetailPhotoUrls(Object.fromEntries(entries.filter(([, u]) => Boolean(u))))
        }
      } catch {
        if (active) {
          setDetailPhotos([])
        }
      }
    }

    void load()

    return () => {
      active = false
      for (const url of createdUrls) {
        URL.revokeObjectURL(url)
      }
    }
  }, [selectedTicketId, useCases])

  React.useEffect(() => {
    if (!draft) {
      return
    }
    setTitle(draft.title)
    setCategory(draft.category ?? 'Averia')
    setPriority(draft.priority ?? 'Media')
    setDescription('')
    setAssignedToUserId('')
    setCustomerName('')
    setCustomerPhone('')
    setAddress('')
    setScheduledVisitLocal('')
    setReferenceLabel(draft.referenceLabel ?? '')
    setPickedLat(draft.latitude ?? null)
    setPickedLng(draft.longitude ?? null)
    setDraftMeta(draft)
    setShowMapPicker(true)
    setShowCreateModal(true)
    onConsumeDraft()
  }, [draft, onConsumeDraft])

  const filteredTickets = React.useMemo(() => {
    const term = search.trim().toLowerCase()
    return tickets.filter((ticket) => {
      if (priorityFilter !== 'ALL' && ticket.priority !== priorityFilter) {
        return false
      }
      if (assigneeFilter === 'UNASSIGNED' && ticket.assignedToUserId !== null) {
        return false
      }
      if (
        assigneeFilter !== 'ALL' &&
        assigneeFilter !== 'UNASSIGNED' &&
        ticket.assignedToUserId !== assigneeFilter
      ) {
        return false
      }
      if (!term) {
        return true
      }
      return (
        ticket.code.toLowerCase().includes(term) ||
        ticket.title.toLowerCase().includes(term) ||
        (ticket.customerName?.toLowerCase().includes(term) ?? false) ||
        (ticket.address?.toLowerCase().includes(term) ?? false) ||
        (ticket.referenceLabel?.toLowerCase().includes(term) ?? false) ||
        (ticket.assignedToName?.toLowerCase().includes(term) ?? false)
      )
    })
  }, [assigneeFilter, priorityFilter, search, tickets])

  const openCreateModal = () => {
    setTitle('')
    setDescription('')
    setCategory('Averia')
    setPriority('Media')
    setAssignedToUserId('')
    setCustomerName('')
    setCustomerPhone('')
    setAddress('')
    setScheduledVisitLocal('')
    setReferenceLabel('')
    setPickedLat(null)
    setPickedLng(null)
    setCreateRefPhotos((prev) => {
      prev.forEach((p) => URL.revokeObjectURL(p.previewUrl))
      return []
    })
    setDraftMeta(null)
    setShowMapPicker(false)
    setShowCreateModal(true)
  }

  const openCloseModal = (ticket: SupportTicket) => {
    setSelectedTicketId(null)
    setResolvingTicket(ticket)
    setWorkOutcome(ticket.workOutcome || OUTCOME_PRESETS[0])
    setResolutionNote(ticket.resolutionNote || '')
    setFinalRxInput(
      ticket.finalRxSignalDbm !== null ? String(ticket.finalRxSignalDbm) : '',
    )
    setMaterials(ticket.materialsUsed.length > 0 ? [...ticket.materialsUsed] : [])
    setNewMatName('')
    setNewMatQty('1')
    setNewMatUnit('und')
    setPendingPhotos((prev) => {
      prev.forEach((p) => URL.revokeObjectURL(p.previewUrl))
      return []
    })
  }

  const closeResolutionModal = () => {
    setPendingPhotos((prev) => {
      prev.forEach((p) => URL.revokeObjectURL(p.previewUrl))
      return []
    })
    setResolvingTicket(null)
  }

  const handleSelectCreateRefPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    if (files.length === 0) {
      return
    }
    const remaining = Math.max(0, 5 - createRefPhotos.length)
    const selected = files.slice(0, remaining)
    const list: { file: File; previewUrl: string }[] = []
    for (const raw of selected) {
      const compressed = await compressFieldPhoto(raw)
      list.push({ file: compressed, previewUrl: URL.createObjectURL(compressed) })
    }
    setCreateRefPhotos((prev) => [...prev, ...list])
    if (createPhotoInputRef.current) {
      createPhotoInputRef.current.value = ''
    }
  }

  const handleUploadDetailPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!selectedTicket) {
      return
    }
    const files = Array.from(e.target.files ?? [])
    if (files.length === 0) {
      return
    }
    try {
      setIsUploadingDetailPhoto(true)
      const stage = selectedTicket.status === 'Resuelto' ? 'Evidencia' : 'Referencia'
      for (const raw of files) {
        const compressed = await compressFieldPhoto(raw)
        const uploaded = await useCases.uploadTicketPhoto(
          selectedTicket.id,
          compressed,
          null,
          stage,
        )
        const url = await useCases.fetchTicketPhotoBlobUrl(uploaded.id)
        setDetailPhotos((prev) => [uploaded, ...prev])
        setDetailPhotoUrls((prev) => ({ ...prev, [uploaded.id]: url }))
      }
      await onRefreshTickets()
      toast.success('Foto de referencia subida.')
    } catch (error) {
      toast.error(
        error instanceof Error && error.message ? error.message : 'No se pudo subir la foto.',
      )
    } finally {
      setIsUploadingDetailPhoto(false)
      if (detailPhotoInputRef.current) {
        detailPhotoInputRef.current.value = ''
      }
    }
  }

  const handleDeleteDetailPhoto = async (photoId: string) => {
    try {
      await useCases.deleteTicketPhoto(photoId)
      setDetailPhotos((prev) => prev.filter((p) => p.id !== photoId))
      await onRefreshTickets()
      toast.success('Foto eliminada.')
    } catch {
      toast.error('No se pudo eliminar la foto.')
    }
  }

  const handleSubmitCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      return
    }
    const created = await onCreateTicket({
      title: title.trim(),
      description: description.trim() || null,
      category,
      priority,
      napBoxId: draftMeta?.napBoxId ?? null,
      onuId: draftMeta?.onuId ?? null,
      alertId: draftMeta?.alertId ?? null,
      customerName: customerName.trim() || null,
      customerPhone: customerPhone.trim() || null,
      address: address.trim() || null,
      scheduledVisitUtc: scheduledVisitLocal
        ? new Date(scheduledVisitLocal).toISOString()
        : null,
      referenceLabel: referenceLabel.trim() || null,
      latitude: pickedLat,
      longitude: pickedLng,
      assignedToUserId: assignedToUserId || null,
    })

    if (created && createRefPhotos.length > 0) {
      for (const item of createRefPhotos) {
        try {
          await useCases.uploadTicketPhoto(created.id, item.file, 'Referencia inicial', 'Referencia')
        } catch {
          toast.error('Una de las fotos de referencia no se pudo subir.')
        }
      }
      await onRefreshTickets()
    }

    setCreateRefPhotos((prev) => {
      prev.forEach((p) => URL.revokeObjectURL(p.previewUrl))
      return []
    })
    setShowCreateModal(false)
    setDraftMeta(null)
  }

  const handleAddPresetMaterial = (preset: TicketMaterialItem) => {
    setMaterials((prev) => {
      const idx = prev.findIndex((m) => m.name.toLowerCase() === preset.name.toLowerCase())
      if (idx >= 0) {
        return prev.map((m, i) =>
          i === idx ? { ...m, quantity: m.quantity + preset.quantity } : m,
        )
      }
      return [...prev, { ...preset }]
    })
  }

  const handleAddCustomMaterial = () => {
    const qty = Number(newMatQty)
    if (!newMatName.trim() || Number.isNaN(qty) || qty <= 0) {
      return
    }
    setMaterials((prev) => [
      ...prev,
      { name: newMatName.trim(), quantity: qty, unit: newMatUnit.trim() || 'und' },
    ])
    setNewMatName('')
    setNewMatQty('1')
    setNewMatUnit('und')
  }

  const handleSelectClosePhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    if (files.length === 0) {
      return
    }
    const remainingSlots = Math.max(0, 5 - pendingPhotos.length)
    const selected = files.slice(0, remainingSlots)
    const compressedList: { file: File; previewUrl: string }[] = []

    for (const rawFile of selected) {
      const compressed = await compressFieldPhoto(rawFile)
      compressedList.push({
        file: compressed,
        previewUrl: URL.createObjectURL(compressed),
      })
    }

    setPendingPhotos((prev) => [...prev, ...compressedList])
    if (closePhotoInputRef.current) {
      closePhotoInputRef.current.value = ''
    }
  }

  const handleConfirmResolve = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!resolvingTicket || !resolutionNote.trim()) {
      return
    }

    const parsedRx =
      finalRxInput.trim().length > 0 && !Number.isNaN(Number(finalRxInput))
        ? Number(finalRxInput)
        : null

    try {
      setIsSubmittingClose(true)
      for (const item of pendingPhotos) {
        await useCases.uploadTicketPhoto(resolvingTicket.id, item.file, null, 'Evidencia')
      }

      const resolved = await onResolveTicket(resolvingTicket.id, {
        resolutionNote: resolutionNote.trim(),
        workOutcome: workOutcome.trim() || null,
        materialsUsed: materials,
        finalRxSignalDbm: parsedRx,
      })

      await onRefreshTickets()
      closeResolutionModal()

      if (resolved) {
        setReportTicket({
          ...resolved,
          photoCount: Math.max(resolved.photoCount, pendingPhotos.length),
        })
      }
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : 'No se pudo completar el cierre del ticket.',
      )
    } finally {
      setIsSubmittingClose(false)
    }
  }

  const handleDropOnColumn = async (targetStatus: TicketStatus) => {
    setDragOverColumn(null)
    if (!draggedTicketId) {
      return
    }
    const ticket = tickets.find((t) => t.id === draggedTicketId)
    setDraggedTicketId(null)
    if (!ticket || ticket.status === targetStatus) {
      return
    }

    if (targetStatus === 'Resuelto') {
      openCloseModal(ticket)
      return
    }

    await onUpdateTicket(ticket.id, { status: targetStatus })
  }

  return (
    <div className="w-full p-4 md:p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-border/70">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative w-full sm:w-64">
            <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar cliente, código, dirección..."
              className="pl-8 h-8 text-xs bg-transparent border-border/70 focus-visible:ring-1"
            />
          </div>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'ALL' | TicketPriority)}
            className="h-8 rounded-lg border border-border/70 bg-transparent px-2.5 text-xs text-muted-foreground hover:text-foreground focus:outline-none"
          >
            <option value="ALL">Prioridad: Todas</option>
            <option value="Critica">Crítica</option>
            <option value="Alta">Alta</option>
            <option value="Media">Media</option>
            <option value="Baja">Baja</option>
          </select>

          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="h-8 rounded-lg border border-border/70 bg-transparent px-2.5 text-xs text-muted-foreground hover:text-foreground focus:outline-none"
          >
            <option value="ALL">Técnico: Todos</option>
            <option value="UNASSIGNED">Sin asignar</option>
            {assignees.map((a) => (
              <option key={a.userId} value={a.userId}>
                {a.fullName}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="inline-flex items-center rounded-lg border border-border/70 p-0.5 bg-muted/30">
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                viewMode === 'kanban'
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Kanban className="h-3.5 w-3.5" />
              Tablero
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              Lista
            </button>
          </div>

          <Button size="sm" className="h-8 px-3 text-xs font-medium" onClick={openCreateModal}>
            <Plus className="h-3.5 w-3.5 mr-1" />
            Nuevo ticket
          </Button>
        </div>
      </div>

      {viewMode === 'kanban' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-border/70 bg-muted/35 p-1 lg:hidden">
            {COLUMNS.map((col) => {
              const count = filteredTickets.filter((t) => t.status === col.status).length
              const isSelected = mobileColumn === col.status
              return (
                <button
                  key={col.status}
                  type="button"
                  onClick={() => setMobileColumn(col.status)}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 px-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-card text-foreground shadow-xs font-semibold'
                      : 'text-muted-foreground'
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${col.dotClass}`} />
                  <span className="truncate">{col.title}</span>
                  <span className="font-mono text-[10px] opacity-75">{count}</span>
                </button>
              )
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {COLUMNS.map((col) => {
            const colTickets = filteredTickets.filter((t) => t.status === col.status)
            const isOver = dragOverColumn === col.status
            const isVisibleOnMobile = mobileColumn === col.status

            return (
              <section
                key={col.status}
                onDragOver={(e) => {
                  e.preventDefault()
                  if (dragOverColumn !== col.status) {
                    setDragOverColumn(col.status)
                  }
                }}
                onDragLeave={() => {
                  if (dragOverColumn === col.status) {
                    setDragOverColumn(null)
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault()
                  void handleDropOnColumn(col.status)
                }}
                className={`${isVisibleOnMobile ? 'flex' : 'hidden lg:flex'} flex-col rounded-2xl p-2 -m-2 min-h-[380px] lg:min-h-[460px] transition-colors ${
                  isOver ? 'bg-primary/5 ring-1 ring-primary/30' : ''
                }`}
              >
                <div className="flex items-center justify-between px-1.5 pb-3">
                  <div className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${col.dotClass}`} />
                    <h2 className="text-xs font-semibold tracking-tight text-foreground">
                      {col.title}
                    </h2>
                    <span className="text-xs text-muted-foreground font-mono">
                      {colTickets.length}
                    </span>
                  </div>
                  {col.status === 'Abierto' && (
                    <button
                      type="button"
                      title="Crear ticket"
                      onClick={openCreateModal}
                      className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="space-y-2.5 flex-1">
                  {isLoading && colTickets.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border/60 py-8 text-center text-xs text-muted-foreground">
                      Cargando...
                    </div>
                  ) : colTickets.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border/60 py-8 text-center text-xs text-muted-foreground/70">
                      Sin tickets
                    </div>
                  ) : (
                    colTickets.map((ticket) => {
                      const prio = getPriorityStyle(ticket.priority)
                      const scheduleLabel = formatShortSchedule(ticket.scheduledVisitUtc)
                      const hasLocation =
                        Boolean(ticket.napBoxId) ||
                        Boolean(ticket.onuId) ||
                        (ticket.latitude !== null && ticket.longitude !== null)

                      return (
                        <article
                          key={ticket.id}
                          draggable
                          onDragStart={() => setDraggedTicketId(ticket.id)}
                          onDragEnd={() => {
                            setDraggedTicketId(null)
                            setDragOverColumn(null)
                          }}
                          onClick={() => setSelectedTicketId(ticket.id)}
                          className="group rounded-xl border border-border/70 bg-card p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:border-foreground/20 hover:shadow-sm transition-all cursor-pointer space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[11px] text-muted-foreground">
                              {ticket.code}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${prio.text}`}
                            >
                              <span className={`h-1.5 w-1.5 rounded-full ${prio.dot}`} />
                              {prio.label}
                            </span>
                          </div>

                          <div className="space-y-1">
                            <p className="text-[13px] font-medium text-foreground leading-snug">
                              {ticket.title}
                            </p>
                            {(ticket.customerName || ticket.address) && (
                              <p className="text-[11px] text-muted-foreground truncate">
                                {[ticket.customerName, ticket.address].filter(Boolean).join(' · ')}
                              </p>
                            )}
                          </div>

                          {ticket.status === 'Resuelto' && (
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="text-emerald-600 dark:text-emerald-400 truncate">
                                {ticket.workOutcome ?? 'Trabajo finalizado'}
                              </span>
                              {ticket.finalRxSignalDbm !== null && (
                                <span className="font-mono text-[10px] text-muted-foreground shrink-0">
                                  {ticket.finalRxSignalDbm.toFixed(1)} dBm
                                </span>
                              )}
                            </div>
                          )}

                          <div className="flex items-center justify-between gap-2 pt-1 text-[11px] text-muted-foreground">
                            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                              <span className="rounded-md bg-muted/70 px-1.5 py-0.5 text-[10px] font-medium">
                                {getCategoryLabel(ticket.category)}
                              </span>
                              {scheduleLabel && ticket.status !== 'Resuelto' && (
                                <span className="inline-flex items-center gap-1 text-[10px] text-primary">
                                  <CalendarClock className="h-3 w-3" />
                                  {scheduleLabel}
                                </span>
                              )}
                              {ticket.customerPhone && (
                                <Phone className="h-3 w-3 text-muted-foreground/75 shrink-0" />
                              )}
                              {hasLocation && (
                                <MapPin className="h-3 w-3 text-muted-foreground/75 shrink-0" />
                              )}
                              {ticket.materialsUsed.length > 0 && (
                                <span className="inline-flex items-center gap-0.5 text-[10px]">
                                  <Package className="h-3 w-3" />
                                  {ticket.materialsUsed.length}
                                </span>
                              )}
                              {ticket.photoCount > 0 && (
                                <span className="inline-flex items-center gap-0.5 text-[10px]">
                                  <Camera className="h-3 w-3" />
                                  {ticket.photoCount}
                                </span>
                              )}
                            </div>

                            <span
                              title={ticket.assignedToName ?? 'Sin asignar'}
                              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border bg-muted/60 text-[10px] font-semibold text-foreground"
                            >
                              {getInitials(ticket.assignedToName)}
                            </span>
                          </div>
                        </article>
                      )
                    })
                  )}
                </div>
              </section>
            )
          })}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-border/70 bg-card divide-y divide-border/60 overflow-hidden">
          {filteredTickets.length === 0 ? (
            <div className="py-12 text-center text-xs text-muted-foreground">
              No hay tickets que coincidan con el filtro.
            </div>
          ) : (
            filteredTickets.map((ticket) => {
              const prio = getPriorityStyle(ticket.priority)
              return (
                <button
                  key={ticket.id}
                  type="button"
                  onClick={() => setSelectedTicketId(ticket.id)}
                  className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left hover:bg-muted/35 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`h-2 w-2 rounded-full shrink-0 ${prio.dot}`} />
                    <span className="font-mono text-xs text-muted-foreground shrink-0">
                      {ticket.code}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-foreground">{ticket.title}</p>
                      {ticket.customerName && (
                        <p className="truncate text-[11px] text-muted-foreground">
                          {ticket.customerName}
                          {ticket.address ? ` · ${ticket.address}` : ''}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 text-[11px] text-muted-foreground">
                    <span className="hidden sm:inline">{getCategoryLabel(ticket.category)}</span>
                    <span className="rounded-md bg-muted/70 px-2 py-0.5 text-[10px]">
                      {ticket.status === 'EnProceso' ? 'En proceso' : ticket.status}
                    </span>
                    <span className="flex h-6 w-6 items-center justify-center rounded-full border border-border bg-muted/50 text-[10px] font-semibold text-foreground">
                      {getInitials(ticket.assignedToName)}
                    </span>
                  </div>
                </button>
              )
            })
          )}
        </div>
      )}

      {selectedTicket && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-[1px]">
          <button
            type="button"
            aria-label="Cerrar detalle"
            className="flex-1 cursor-default"
            onClick={() => setSelectedTicketId(null)}
          />
          <aside className="flex h-full w-full max-w-xl flex-col border-l border-border bg-card shadow-2xl">
            <div className="flex items-center justify-between border-b border-border/70 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-muted-foreground">
                  {selectedTicket.code}
                </span>
                <span className="text-muted-foreground/40">·</span>
                <span className="text-xs text-muted-foreground">
                  {getCategoryLabel(selectedTicket.category)}
                </span>
              </div>
              <Button
                size="icon"
                variant="ghost"
                className="h-7 w-7"
                onClick={() => setSelectedTicketId(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <div className="space-y-1.5">
                <h2 className="text-lg font-semibold tracking-tight text-foreground">
                  {selectedTicket.title}
                </h2>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {selectedTicket.description || 'Sin descripción adicional.'}
                </p>
              </div>

              {(selectedTicket.customerName ||
                selectedTicket.customerPhone ||
                selectedTicket.address ||
                selectedTicket.scheduledVisitUtc) && (
                <div className="rounded-xl border border-border/70 bg-muted/20 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Datos para visita en campo
                    </p>
                    {selectedTicket.scheduledVisitUtc && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-primary">
                        <CalendarClock className="h-3.5 w-3.5" />
                        {formatShortSchedule(selectedTicket.scheduledVisitUtc)}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1 text-xs">
                    {selectedTicket.customerName && (
                      <p className="font-semibold text-foreground flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5 text-muted-foreground" />
                        {selectedTicket.customerName}
                      </p>
                    )}
                    {selectedTicket.address && (
                      <p className="text-muted-foreground flex items-start gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-0.5" />
                        <span>{selectedTicket.address}</span>
                      </p>
                    )}
                  </div>

                  {selectedTicket.customerPhone && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <a
                        href={`tel:${selectedTicket.customerPhone}`}
                        className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-[11px] font-medium text-foreground hover:border-primary/60"
                      >
                        <Phone className="h-3 w-3 text-primary" />
                        Llamar ({selectedTicket.customerPhone})
                      </a>
                      <a
                        href={formatWhatsAppUrl(selectedTicket.customerPhone)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20"
                      >
                        <MessageCircle className="h-3 w-3" />
                        WhatsApp
                      </a>
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-3 rounded-xl border border-border/70 p-4 text-xs">
                <div className="grid grid-cols-3 items-center gap-2">
                  <span className="text-muted-foreground">Estado</span>
                  <div className="col-span-2">
                    {selectedTicket.status === 'Resuelto' ? (
                      <span className="inline-flex items-center gap-1.5 font-medium text-emerald-600 dark:text-emerald-400">
                        <span className="h-2 w-2 rounded-full bg-emerald-500" />
                        Terminado
                      </span>
                    ) : (
                      <select
                        value={selectedTicket.status}
                        disabled={isSaving}
                        onChange={(e) => {
                          const next = e.target.value as TicketStatus
                          if (next === 'Resuelto') {
                            openCloseModal(selectedTicket)
                            return
                          }
                          void onUpdateTicket(selectedTicket.id, { status: next })
                        }}
                        className="h-8 w-full rounded-lg border border-border/70 bg-card px-2.5 text-xs"
                      >
                        <option value="Abierto">Por atender</option>
                        <option value="EnProceso">En proceso</option>
                        <option value="Resuelto">Terminado (generar reporte)...</option>
                      </select>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-3 items-center gap-2">
                  <span className="text-muted-foreground">Prioridad</span>
                  <div className="col-span-2">
                    <select
                      value={selectedTicket.priority}
                      disabled={isSaving || selectedTicket.status === 'Resuelto'}
                      onChange={(e) =>
                        void onUpdateTicket(selectedTicket.id, {
                          priority: e.target.value as TicketPriority,
                        })
                      }
                      className="h-8 w-full rounded-lg border border-border/70 bg-card px-2.5 text-xs"
                    >
                      <option value="Baja">Baja</option>
                      <option value="Media">Media</option>
                      <option value="Alta">Alta</option>
                      <option value="Critica">Crítica</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 items-center gap-2">
                  <span className="text-muted-foreground">Técnico</span>
                  <div className="col-span-2">
                    <select
                      value={selectedTicket.assignedToUserId ?? ''}
                      disabled={isSaving || selectedTicket.status === 'Resuelto'}
                      onChange={(e) => {
                        const val = e.target.value
                        void onUpdateTicket(selectedTicket.id, {
                          assignedToUserId: val || null,
                          clearAssignee: !val,
                        })
                      }}
                      className="h-8 w-full rounded-lg border border-border/70 bg-card px-2.5 text-xs"
                    >
                      <option value="">Sin asignar</option>
                      {assignees.map((a) => (
                        <option key={a.userId} value={a.userId}>
                          {a.fullName}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {selectedTicket.referenceLabel && (
                  <div className="grid grid-cols-3 items-center gap-2">
                    <span className="text-muted-foreground">Referencia red</span>
                    <span className="col-span-2 font-medium text-foreground">
                      {selectedTicket.referenceLabel}
                    </span>
                  </div>
                )}
              </div>

              {(selectedTicket.napBoxId ||
                selectedTicket.onuId ||
                (selectedTicket.latitude !== null && selectedTicket.longitude !== null)) && (
                <div className="flex items-center justify-between rounded-xl border border-border/70 p-3.5 text-xs">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <MapPin className="h-4 w-4 text-primary" />
                    <span className="font-mono text-[11px]">
                      {selectedTicket.latitude !== null && selectedTicket.longitude !== null
                        ? `${selectedTicket.latitude.toFixed(5)}, ${selectedTicket.longitude.toFixed(5)}`
                        : 'Ubicación vinculada'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-[11px]"
                      onClick={() => {
                        const target = selectedTicket
                        setSelectedTicketId(null)
                        onOpenOnMap({
                          napId: target.napBoxId,
                          onuId: target.onuId,
                          lat: target.latitude,
                          lng: target.longitude,
                        })
                      }}
                    >
                      Ver en mapa
                    </Button>
                    {selectedTicket.latitude !== null && selectedTicket.longitude !== null && (
                      <a
                        href={`https://www.google.com/maps?q=${selectedTicket.latitude},${selectedTicket.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-7 items-center rounded-md border border-border px-2 hover:bg-muted"
                        title="Abrir en Google Maps"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-border/70 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
                    <Camera className="h-3.5 w-3.5" />
                    Fotos de referencia / evidencia ({detailPhotos.length}/5)
                  </p>
                  {detailPhotos.length < 5 && (
                    <>
                      <input
                        ref={detailPhotoInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/*"
                        multiple
                        className="hidden"
                        onChange={(e) => void handleUploadDetailPhoto(e)}
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 text-[11px]"
                        disabled={isUploadingDetailPhoto}
                        onClick={() => detailPhotoInputRef.current?.click()}
                      >
                        <Upload className="h-3 w-3 mr-1" />
                        {isUploadingDetailPhoto ? 'Subiendo...' : 'Subir foto'}
                      </Button>
                    </>
                  )}
                </div>

                {detailPhotos.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Adjunta fotos de la fachada, poste o caja NAP para ayudar al técnico antes o
                    después del trabajo.
                  </p>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    {detailPhotos.map((photo) => (
                      <div
                        key={photo.id}
                        className="group relative aspect-square overflow-hidden rounded-lg border border-border bg-muted"
                      >
                        {detailPhotoUrls[photo.id] && (
                          <img
                            src={detailPhotoUrls[photo.id]}
                            alt={photo.stage}
                            className="h-full w-full object-cover"
                          />
                        )}
                        <span className="absolute bottom-1 left-1 rounded bg-black/65 px-1.5 py-0.5 text-[9px] font-medium text-white">
                          {photo.stage === 'Referencia' ? 'Antes' : 'Después'}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleDeleteDetailPhoto(photo.id)}
                          className="absolute top-1 right-1 rounded bg-black/65 p-1 text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {selectedTicket.status === 'Resuelto' && (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                      Resumen de cierre
                    </p>
                    {selectedTicket.finalRxSignalDbm !== null && (
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
                        <Activity className="h-3.5 w-3.5" />
                        Rx {selectedTicket.finalRxSignalDbm.toFixed(2)} dBm
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-semibold text-foreground">
                    {selectedTicket.workOutcome ?? 'Trabajo finalizado'}
                  </p>
                  <p className="text-xs text-muted-foreground whitespace-pre-line">
                    {selectedTicket.resolutionNote}
                  </p>
                  {selectedTicket.materialsUsed.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {selectedTicket.materialsUsed.map((m, idx) => (
                        <span
                          key={`${m.name}-${idx}`}
                          className="rounded-md border border-border bg-card px-2 py-0.5 text-[11px]"
                        >
                          {m.name}: <strong>{m.quantity} {m.unit}</strong>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-border/70 px-5 py-3.5">
              {selectedTicket.status !== 'Resuelto' ? (
                <Button
                  size="sm"
                  className="text-xs"
                  onClick={() => openCloseModal(selectedTicket)}
                >
                  <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
                  Finalizar y generar reporte
                </Button>
              ) : (
                <Button
                  size="sm"
                  className="text-xs"
                  onClick={() => {
                    const target = selectedTicket
                    setSelectedTicketId(null)
                    setReportTicket(target)
                  }}
                >
                  <FileText className="h-3.5 w-3.5 mr-1.5" />
                  Abrir reporte completo / PDF
                </Button>
              )}
            </div>
          </aside>
        </div>
      )}

      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]">
          <form
            onSubmit={(e) => void handleSubmitCreate(e)}
            className="flex max-h-[92vh] w-full max-w-2xl flex-col rounded-2xl border border-border bg-card shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 pt-4 pb-2">
              <span className="text-xs font-medium text-muted-foreground">Nuevo ticket</span>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-7 w-7"
                onClick={() => setShowCreateModal(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 pb-5 space-y-4">
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Título del ticket..."
                required
                autoFocus
                className="w-full bg-transparent text-lg font-semibold text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
              />

              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                placeholder="Describe el problema, qué equipo llevar o instrucciones para el técnico..."
                className="w-full resize-none bg-transparent text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none"
              />

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as TicketCategory)}
                  className="h-8 rounded-lg border border-border/80 bg-muted/30 px-2.5 text-xs"
                >
                  <option value="Averia">Avería</option>
                  <option value="Instalacion">Instalación</option>
                  <option value="Revision">Revisión</option>
                </select>

                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TicketPriority)}
                  className="h-8 rounded-lg border border-border/80 bg-muted/30 px-2.5 text-xs"
                >
                  <option value="Baja">Baja</option>
                  <option value="Media">Media</option>
                  <option value="Alta">Alta</option>
                  <option value="Critica">Crítica</option>
                </select>

                <select
                  value={assignedToUserId}
                  onChange={(e) => setAssignedToUserId(e.target.value)}
                  className="h-8 rounded-lg border border-border/80 bg-muted/30 px-2.5 text-xs"
                >
                  <option value="">Sin asignar</option>
                  {assignees.map((a) => (
                    <option key={a.userId} value={a.userId}>
                      {a.fullName}
                    </option>
                  ))}
                </select>

                <Button
                  type="button"
                  size="sm"
                  variant={showMapPicker || pickedLat !== null ? 'secondary' : 'outline'}
                  className="h-8 text-xs"
                  onClick={() => setShowMapPicker((prev) => !prev)}
                >
                  <MapPin className="h-3.5 w-3.5 mr-1 text-primary" />
                  {pickedLat !== null ? 'Ubicación fijada' : 'Elegir en mapa'}
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <Input
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nombre del cliente"
                  className="h-8 text-xs"
                />
                <Input
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Teléfono / WhatsApp (+51 9...)"
                  className="h-8 text-xs"
                />
                <Input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Dirección y referencia de fachada"
                  className="h-8 text-xs"
                />
                <Input
                  type="datetime-local"
                  value={scheduledVisitLocal}
                  onChange={(e) => setScheduledVisitLocal(e.target.value)}
                  title="Fecha y hora programada de visita"
                  className="h-8 text-xs"
                />
              </div>

              <Input
                value={referenceLabel}
                onChange={(e) => setReferenceLabel(e.target.value)}
                placeholder="Referencia de red (ej. NAP-N01 Puerto 4, Poste 14)"
                className="h-8 text-xs"
              />

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <Camera className="h-3.5 w-3.5" />
                    Fotos de referencia ({createRefPhotos.length}/5)
                  </span>
                  <input
                    ref={createPhotoInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => void handleSelectCreateRefPhotos(e)}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 text-[11px]"
                    disabled={createRefPhotos.length >= 5}
                    onClick={() => createPhotoInputRef.current?.click()}
                  >
                    <Upload className="h-3 w-3 mr-1" />
                    Adjuntar fotos
                  </Button>
                </div>

                {createRefPhotos.length > 0 && (
                  <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                    {createRefPhotos.map((item, idx) => (
                      <div
                        key={item.previewUrl}
                        className="relative aspect-square overflow-hidden rounded-lg border border-border"
                      >
                        <img
                          src={item.previewUrl}
                          alt="Referencia"
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            URL.revokeObjectURL(item.previewUrl)
                            setCreateRefPhotos((prev) => prev.filter((_, i) => i !== idx))
                          }}
                          className="absolute top-1 right-1 rounded bg-black/70 p-0.5 text-white cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {showMapPicker && (
                <div className="pt-1">
                  <TicketLocationPickerMap
                    latitude={pickedLat}
                    longitude={pickedLng}
                    onChangeLocation={(lat, lng) => {
                      setPickedLat(lat)
                      setPickedLng(lng)
                    }}
                  />
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-border/70 px-5 py-3">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="text-xs"
                onClick={() => setShowCreateModal(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" size="sm" className="text-xs" disabled={isSaving || !title.trim()}>
                {isSaving ? 'Creando...' : 'Crear ticket'}
              </Button>
            </div>
          </form>
        </div>
      )}

      {resolvingTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]">
          <form
            onSubmit={(e) => void handleConfirmResolve(e)}
            className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-border bg-card shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-border/70 px-5 py-3.5">
              <div>
                <p className="text-xs font-mono text-muted-foreground">{resolvingTicket.code}</p>
                <h3 className="text-sm font-semibold text-foreground">
                  Reporte de cierre · {resolvingTicket.title}
                </h3>
              </div>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-7 w-7"
                onClick={closeResolutionModal}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <div className="space-y-2">
                <label className="text-xs font-medium text-foreground">¿En qué se quedó?</label>
                <div className="flex flex-wrap gap-1.5">
                  {OUTCOME_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setWorkOutcome(preset)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] transition-colors cursor-pointer ${
                        workOutcome === preset
                          ? 'border-primary bg-primary/10 text-primary font-medium'
                          : 'border-border/70 text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <Input
                  value={workOutcome}
                  onChange={(e) => setWorkOutcome(e.target.value)}
                  className="h-8 text-xs"
                  placeholder="Acuerdo o resultado final..."
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-medium text-foreground">Trabajo realizado</label>
                  <textarea
                    value={resolutionNote}
                    onChange={(e) => setResolutionNote(e.target.value)}
                    rows={3}
                    required
                    placeholder="Qué se reparó, fusionó o instaló y pruebas realizadas..."
                    className="w-full rounded-xl border border-border/80 bg-transparent px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground">
                    Potencia Rx final (dBm)
                  </label>
                  <Input
                    type="number"
                    step="0.1"
                    value={finalRxInput}
                    onChange={(e) => setFinalRxInput(e.target.value)}
                    placeholder="Ej. -18.5"
                    className="h-9 text-xs font-mono"
                  />
                  <p className="text-[10px] text-muted-foreground">
                    Óptima: -15 a -24 dBm
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                  <Package className="h-3.5 w-3.5 text-muted-foreground" />
                  Materiales usados
                </label>

                <div className="flex flex-wrap gap-1.5">
                  {MATERIAL_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => handleAddPresetMaterial(preset)}
                      className="rounded-lg border border-border/70 px-2 py-1 text-[11px] text-muted-foreground hover:border-primary/60 hover:text-foreground transition-colors cursor-pointer"
                    >
                      + {preset.name}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-12 gap-2">
                  <Input
                    value={newMatName}
                    onChange={(e) => setNewMatName(e.target.value)}
                    placeholder="Material..."
                    className="col-span-6 h-8 text-xs"
                  />
                  <Input
                    type="number"
                    min="0.5"
                    step="0.5"
                    value={newMatQty}
                    onChange={(e) => setNewMatQty(e.target.value)}
                    className="col-span-2 h-8 text-xs"
                  />
                  <Input
                    value={newMatUnit}
                    onChange={(e) => setNewMatUnit(e.target.value)}
                    placeholder="und/m"
                    className="col-span-2 h-8 text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="col-span-2 h-8 text-xs"
                    onClick={handleAddCustomMaterial}
                  >
                    Añadir
                  </Button>
                </div>

                {materials.length > 0 && (
                  <div className="divide-y divide-border/60 rounded-xl border border-border/70">
                    {materials.map((item, idx) => (
                      <div
                        key={`${item.name}-${idx}`}
                        className="flex items-center justify-between px-3 py-1.5 text-xs"
                      >
                        <span>{item.name}</span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-muted-foreground">
                            {item.quantity} {item.unit}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setMaterials((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="text-muted-foreground hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                    <Camera className="h-3.5 w-3.5 text-muted-foreground" />
                    Fotos del trabajo terminado ({pendingPhotos.length}/5)
                  </label>
                  <input
                    ref={closePhotoInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => void handleSelectClosePhotos(e)}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 text-[11px]"
                    disabled={pendingPhotos.length >= 5}
                    onClick={() => closePhotoInputRef.current?.click()}
                  >
                    <Upload className="h-3 w-3 mr-1" />
                    Subir fotos
                  </Button>
                </div>

                {pendingPhotos.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {pendingPhotos.map((item, idx) => (
                      <div
                        key={item.previewUrl}
                        className="relative aspect-square overflow-hidden rounded-lg border border-border"
                      >
                        <img
                          src={item.previewUrl}
                          alt="Evidencia"
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            URL.revokeObjectURL(item.previewUrl)
                            setPendingPhotos((prev) => prev.filter((_, i) => i !== idx))
                          }}
                          className="absolute top-1 right-1 rounded bg-black/70 p-0.5 text-white cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-border/70 px-5 py-3">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="text-xs"
                onClick={closeResolutionModal}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                size="sm"
                className="text-xs"
                disabled={isSubmittingClose || !resolutionNote.trim()}
              >
                <FileText className="h-3.5 w-3.5 mr-1.5" />
                {isSubmittingClose ? 'Guardando...' : 'Cerrar y generar reporte'}
              </Button>
            </div>
          </form>
        </div>
      )}

      {reportTicket && (
        <TicketReportModal
          ticket={reportTicket}
          useCases={useCases}
          onClose={() => setReportTicket(null)}
          onOpenOnMap={onOpenOnMap}
          onPhotosChanged={() => void onRefreshTickets()}
        />
      )}
    </div>
  )
}
