import * as React from 'react'
import {
  CheckCircle2,
  ExternalLink,
  MapPin,
  Play,
  Plus,
  Search,
  Ticket,
  UserCheck,
} from 'lucide-react'
import {
  formatUserRoleLabel,
  type CreateTicketPayload,
  type SupportTicket,
  type TicketAssignee,
  type TicketCategory,
  type TicketPriority,
  type TicketStatus,
  type UpdateTicketPayload,
} from '@/core/domain/outside-plant/models'
import { Badge } from '@/presentation/design-system/components/badge'
import { Button } from '@/presentation/design-system/components/button'
import { Input } from '@/presentation/design-system/components/input'
import { PanelHeader } from '@/presentation/design-system/components/panel-header'
import { ScrollArea } from '@/presentation/design-system/components/scroll-area'
import { cn } from '@/presentation/design-system/cn'

export interface TicketDraftContext {
  title: string
  category: TicketCategory
  priority: TicketPriority
  napBoxId?: string | null
  onuId?: string | null
  alertId?: string | null
  referenceLabel?: string | null
  latitude?: number | null
  longitude?: number | null
}

interface TicketsPanelProps {
  tickets: SupportTicket[]
  assignees: TicketAssignee[]
  draft: TicketDraftContext | null
  isLoading: boolean
  isSaving: boolean
  onClearDraft: () => void
  onCreateTicket: (payload: CreateTicketPayload) => Promise<void>
  onUpdateTicket: (ticketId: string, payload: UpdateTicketPayload) => Promise<void>
  onResolveTicket: (ticketId: string, resolutionNote: string) => Promise<void>
  onFocusCoordinate: (lat: number, lng: number) => void
  onClose: () => void
}

function getPriorityBadgeVariant(priority: TicketPriority) {
  switch (priority) {
    case 'Critica':
      return 'crimson' as const
    case 'Alta':
      return 'amber' as const
    case 'Media':
      return 'default' as const
    default:
      return 'secondary' as const
  }
}

function formatPriorityLabel(priority: TicketPriority): string {
  switch (priority) {
    case 'Critica':
      return 'Crítica'
    default:
      return priority
  }
}

function formatCategoryLabel(category: TicketCategory): string {
  switch (category) {
    case 'Averia':
      return 'Avería'
    case 'Instalacion':
      return 'Instalación'
    case 'Revision':
      return 'Revisión'
  }
}

function formatStatusLabel(status: TicketStatus): string {
  switch (status) {
    case 'Abierto':
      return 'Abierto'
    case 'EnProceso':
      return 'En proceso'
    case 'Resuelto':
      return 'Resuelto'
  }
}

export function TicketsPanel({
  tickets,
  assignees,
  draft,
  isLoading,
  isSaving,
  onClearDraft,
  onCreateTicket,
  onUpdateTicket,
  onResolveTicket,
  onFocusCoordinate,
  onClose,
}: TicketsPanelProps) {
  const [statusFilter, setStatusFilter] = React.useState<TicketStatus | 'All'>('All')
  const [search, setSearch] = React.useState('')
  const [showForm, setShowForm] = React.useState(Boolean(draft))

  const [title, setTitle] = React.useState(draft?.title ?? '')
  const [description, setDescription] = React.useState('')
  const [category, setCategory] = React.useState<TicketCategory>(draft?.category ?? 'Averia')
  const [priority, setPriority] = React.useState<TicketPriority>(draft?.priority ?? 'Media')
  const [assignedToUserId, setAssignedToUserId] = React.useState<string>('')

  const [resolvingTicketId, setResolvingTicketId] = React.useState<string | null>(null)
  const [resolutionNote, setResolutionNote] = React.useState('')

  React.useEffect(() => {
    if (!draft) {
      return
    }
    setShowForm(true)
    setTitle(draft.title)
    setCategory(draft.category)
    setPriority(draft.priority)
    setDescription('')
  }, [draft])

  const filteredTickets = React.useMemo(() => {
    const term = search.trim().toLowerCase()
    return tickets.filter((ticket) => {
      if (statusFilter !== 'All' && ticket.status !== statusFilter) {
        return false
      }
      if (!term) {
        return true
      }
      return (
        ticket.code.toLowerCase().includes(term) ||
        ticket.title.toLowerCase().includes(term) ||
        (ticket.referenceLabel?.toLowerCase().includes(term) ?? false) ||
        (ticket.assignedToName?.toLowerCase().includes(term) ?? false)
      )
    })
  }, [search, statusFilter, tickets])

  const openCount = tickets.filter((t) => t.status !== 'Resuelto').length

  const handleSubmitCreate = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!title.trim()) {
      return
    }

    await onCreateTicket({
      title: title.trim(),
      description: description.trim() || null,
      category,
      priority,
      napBoxId: draft?.napBoxId ?? null,
      onuId: draft?.onuId ?? null,
      alertId: draft?.alertId ?? null,
      referenceLabel: draft?.referenceLabel ?? null,
      latitude: draft?.latitude ?? null,
      longitude: draft?.longitude ?? null,
      assignedToUserId: assignedToUserId || null,
    })

    setTitle('')
    setDescription('')
    setAssignedToUserId('')
    setShowForm(false)
    onClearDraft()
  }

  const handleConfirmResolve = async (ticketId: string) => {
    if (!resolutionNote.trim()) {
      return
    }
    await onResolveTicket(ticketId, resolutionNote.trim())
    setResolvingTicketId(null)
    setResolutionNote('')
  }

  return (
    <aside className="flex h-full w-full flex-col bg-card">
      <PanelHeader
        icon={Ticket}
        title="Tickets de soporte"
        subtitle="Seguimiento de averías, instalaciones y revisiones en campo"
        badge={<Badge variant={openCount > 0 ? 'amber' : 'emerald'}>{openCount} activos</Badge>}
        onClose={onClose}
      />

      <div className="space-y-2.5 border-b border-border bg-muted/25 px-5 py-3">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por código, título o técnico..."
              className="h-8.5 pl-8 text-xs"
            />
          </div>
          <Button
            size="sm"
            variant={showForm ? 'secondary' : 'default'}
            onClick={() => {
              if (showForm) {
                setShowForm(false)
                onClearDraft()
              } else {
                setShowForm(true)
              }
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            Nuevo
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {(
            [
              { id: 'All', label: 'Todos' },
              { id: 'Abierto', label: 'Abiertos' },
              { id: 'EnProceso', label: 'En proceso' },
              { id: 'Resuelto', label: 'Resueltos' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setStatusFilter(item.id)}
              className={cn(
                'cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors',
                statusFilter === item.id
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary/70 text-muted-foreground hover:text-foreground',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <ScrollArea className="flex-1 px-5 py-4">
        <div className="space-y-4">
          {showForm && (
            <form
              onSubmit={handleSubmitCreate}
              className="space-y-3 rounded-xl border border-primary/35 bg-primary/5 p-3.5"
            >
              <div className="flex items-center justify-between">
                <p className="font-display text-xs font-bold text-foreground">Crear ticket</p>
                {draft?.referenceLabel && (
                  <Badge variant="default">{draft.referenceLabel}</Badge>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-muted-foreground">Título</label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ej. Revisar potencia baja en NAP-N01-A"
                  required
                  className="h-8.5 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-muted-foreground">
                    Categoría
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as TicketCategory)}
                    className="h-8.5 w-full rounded-lg border border-input bg-card px-2.5 text-xs text-foreground"
                  >
                    <option value="Averia">Avería</option>
                    <option value="Instalacion">Instalación</option>
                    <option value="Revision">Revisión</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-muted-foreground">
                    Prioridad
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as TicketPriority)}
                    className="h-8.5 w-full rounded-lg border border-input bg-card px-2.5 text-xs text-foreground"
                  >
                    <option value="Baja">Baja</option>
                    <option value="Media">Media</option>
                    <option value="Alta">Alta</option>
                    <option value="Critica">Crítica</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-muted-foreground">
                  Asignar a técnico / operador
                </label>
                <select
                  value={assignedToUserId}
                  onChange={(e) => setAssignedToUserId(e.target.value)}
                  className="h-8.5 w-full rounded-lg border border-input bg-card px-2.5 text-xs text-foreground"
                >
                  <option value="">Sin asignar</option>
                  {assignees.map((member) => (
                    <option key={member.userId} value={member.userId}>
                      {member.fullName} ({formatUserRoleLabel(member.role)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-muted-foreground">
                  Detalle operativo (opcional)
                </label>
                <Input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Síntoma, teléfono o referencia de acceso"
                  className="h-8.5 text-xs"
                />
              </div>

              <div className="flex justify-end gap-1.5 pt-1">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setShowForm(false)
                    onClearDraft()
                  }}
                >
                  Cancelar
                </Button>
                <Button type="submit" size="sm" disabled={isSaving || !title.trim()}>
                  {isSaving ? 'Creando...' : 'Guardar ticket'}
                </Button>
              </div>
            </form>
          )}

          {isLoading ? (
            <div className="rounded-xl border border-border bg-muted/25 p-6 text-center text-xs text-muted-foreground">
              Cargando tickets...
            </div>
          ) : filteredTickets.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-muted/25 p-6 text-center">
              <Ticket className="mx-auto h-7 w-7 text-muted-foreground" />
              <p className="font-display mt-2 text-sm font-semibold text-foreground">
                No hay tickets en esta vista
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Puedes crear uno desde el botón Nuevo o directamente desde cualquier caja NAP, ONU o
                alerta.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredTickets.map((ticket) => {
                const isResolving = resolvingTicketId === ticket.id
                const hasLocation = ticket.latitude !== null && ticket.longitude !== null
                const googleMapsUrl = hasLocation
                  ? `https://www.google.com/maps/search/?api=1&query=${ticket.latitude},${ticket.longitude}`
                  : null

                return (
                  <div
                    key={ticket.id}
                    className="space-y-2.5 rounded-xl border border-border bg-muted/25 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[11px] font-bold text-primary">
                            {ticket.code}
                          </span>
                          <Badge variant={getPriorityBadgeVariant(ticket.priority)}>
                            {formatPriorityLabel(ticket.priority)}
                          </Badge>
                          <Badge variant="secondary">{formatCategoryLabel(ticket.category)}</Badge>
                        </div>
                        <p className="font-display mt-1 text-xs font-bold text-foreground">
                          {ticket.title}
                        </p>
                      </div>
                      <Badge
                        variant={
                          ticket.status === 'Resuelto'
                            ? 'emerald'
                            : ticket.status === 'EnProceso'
                              ? 'default'
                              : 'amber'
                        }
                      >
                        {formatStatusLabel(ticket.status)}
                      </Badge>
                    </div>

                    {ticket.description && (
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {ticket.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                      {ticket.referenceLabel && (
                        <span className="rounded-md bg-secondary px-2 py-0.5 font-medium text-foreground">
                          {ticket.referenceLabel}
                        </span>
                      )}
                      <span>
                        {new Date(ticket.createdUtc).toLocaleString('es-PE', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    {ticket.status !== 'Resuelto' && (
                      <div className="flex items-center gap-2">
                        <UserCheck className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <select
                          value={ticket.assignedToUserId ?? ''}
                          onChange={(e) => {
                            const val = e.target.value
                            void onUpdateTicket(ticket.id, {
                              assignedToUserId: val || null,
                              clearAssignee: !val,
                            })
                          }}
                          className="h-7.5 flex-1 rounded-lg border border-input bg-card px-2 text-xs text-foreground"
                        >
                          <option value="">Sin asignar</option>
                          {assignees.map((member) => (
                            <option key={member.userId} value={member.userId}>
                              {member.fullName}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {ticket.resolutionNote && (
                      <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/8 px-2.5 py-2 text-xs text-emerald-800 dark:text-emerald-300">
                        <strong>Resolución:</strong> {ticket.resolutionNote}
                      </div>
                    )}

                    {isResolving && (
                      <div className="space-y-2 rounded-lg border border-border bg-card p-2.5">
                        <Input
                          value={resolutionNote}
                          onChange={(e) => setResolutionNote(e.target.value)}
                          placeholder="Describe cómo se resolvió el ticket..."
                          className="h-8 text-xs"
                        />
                        <div className="flex justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setResolvingTicketId(null)
                              setResolutionNote('')
                            }}
                          >
                            Cancelar
                          </Button>
                          <Button
                            size="sm"
                            disabled={!resolutionNote.trim() || isSaving}
                            onClick={() => void handleConfirmResolve(ticket.id)}
                          >
                            Confirmar cierre
                          </Button>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-border/60 pt-2.5">
                      <div className="flex items-center gap-1.5">
                        {hasLocation && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => onFocusCoordinate(ticket.latitude!, ticket.longitude!)}
                          >
                            <MapPin className="h-3.5 w-3.5" />
                            Mapa
                          </Button>
                        )}
                        {googleMapsUrl && (
                          <a
                            href={googleMapsUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex h-7.5 items-center gap-1 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-secondary/70"
                          >
                            <ExternalLink className="h-3.5 w-3.5 text-primary" />
                            Google Maps
                          </a>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {ticket.status === 'Abierto' && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isSaving}
                            onClick={() =>
                              void onUpdateTicket(ticket.id, { status: 'EnProceso' })
                            }
                          >
                            <Play className="h-3 w-3" />
                            Iniciar
                          </Button>
                        )}
                        {ticket.status !== 'Resuelto' && !isResolving && (
                          <Button
                            size="sm"
                            disabled={isSaving}
                            onClick={() => {
                              setResolvingTicketId(ticket.id)
                              setResolutionNote('')
                            }}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Resolver
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </ScrollArea>
    </aside>
  )
}
