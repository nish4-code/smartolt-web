import * as React from 'react'
import {
  Activity,
  AlertTriangle,
  Box,
  Cable,
  Camera,
  CheckCircle2,
  GitBranch,
  Image as ImageIcon,
  Layers,
  MapPin,
  Move,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  ShieldAlert,
  Ticket,
  Trash2,
  ZapOff,
} from 'lucide-react'
import {
  formatOpticalPowerDbm,
  type EnclosureType,
  type FieldPhoto,
  type FieldPhotoCategory,
  type NapPortDetail,
  type NapPortDiagram,
  type NapTechnicalSheet,
  type PhysicalCapacityStatus,
  type TopologyTraceResult,
  type UpdateNapBoxPayload,
  type UpdateNapTechnicalSheetPayload,
  type UpsertNapSplitterPayload,
} from '@/core/domain/outside-plant/models'
import { compressFieldPhoto } from '@/infrastructure/media/imageCompressor'
import { Badge } from '@/presentation/design-system/components/badge'
import { Button } from '@/presentation/design-system/components/button'
import { Input } from '@/presentation/design-system/components/input'
import { PanelHeader } from '@/presentation/design-system/components/panel-header'
import { ScrollArea } from '@/presentation/design-system/components/scroll-area'
import { Separator } from '@/presentation/design-system/components/separator'
import { cn } from '@/presentation/design-system/cn'

interface NapDiagramPanelProps {
  diagram: NapPortDiagram
  technicalSheet: NapTechnicalSheet | null
  photos: FieldPhoto[]
  traceResult: TopologyTraceResult | null
  isLoading: boolean
  isLoadingTrace: boolean
  isSavingSheet: boolean
  isUploadingPhoto: boolean
  isMockMode: boolean
  isMovingOnMap: boolean
  refreshingOnuId: string | null
  onClose: () => void
  onChangeCapacity: (capacity: number) => void
  onUpdateDetails: (payload: UpdateNapBoxPayload) => Promise<void>
  onSaveTechnicalSheet: (payload: UpdateNapTechnicalSheetPayload) => Promise<void>
  onUploadPhoto: (
    file: File,
    category: FieldPhotoCategory,
    note: string | null,
  ) => Promise<void>
  onFetchPhotoUrl: (photoId: string) => Promise<string>
  onDeletePhoto: (photoId: string) => Promise<void>
  onToggleMoveOnMap: () => void
  onTraceUpstream: () => void
  onClearTrace: () => void
  onCreateTicket: () => void
  onDeleteNap: () => Promise<void>
  onRefreshOnuSignal: (onuExternalId: string) => void
  onSimulateOutage: (cause: number) => void
}

function getPortCardClass(port: NapPortDetail) {
  if (!port.isOccupied) {
    return 'border-dashed border-emerald-500/40 bg-emerald-500/5 hover:border-emerald-500/65'
  }

  if (port.status === 'Los') {
    return 'border-rose-500/45 bg-rose-500/8'
  }

  if (port.status === 'PowerFail') {
    return 'border-amber-500/45 bg-amber-500/8'
  }

  if (port.signalQuality === 'Critical') {
    return 'border-rose-500/40 bg-rose-500/5'
  }

  if (port.signalQuality === 'Attenuated') {
    return 'border-amber-500/40 bg-amber-500/5'
  }

  return 'border-border bg-card'
}

function getMatrixCellClass(port: NapPortDetail) {
  if (!port.isOccupied) {
    return 'border-dashed border-emerald-500/45 bg-emerald-500/8 text-emerald-700 dark:text-emerald-300'
  }

  if (port.status === 'Los' || port.signalQuality === 'Critical') {
    return 'border-rose-500 bg-rose-600 text-white'
  }

  if (port.status === 'PowerFail' || port.signalQuality === 'Attenuated') {
    return 'border-amber-500 bg-amber-500 text-slate-950'
  }

  if (port.status === 'Offline') {
    return 'border-border bg-secondary text-muted-foreground'
  }

  return 'border-emerald-600 bg-emerald-600 text-white'
}

function calculateSignalBarPercent(dbm: number | null): number {
  if (dbm === null || Number.isNaN(dbm)) {
    return 0
  }
  const normalized = ((dbm - -30) / (-14 - -30)) * 100
  return Math.max(8, Math.min(100, Math.round(normalized)))
}

function OnuStatusBadge({ status }: { status: NapPortDetail['status'] }) {
  if (status === 'Los') {
    return (
      <Badge variant="crimson">
        <AlertTriangle className="h-3 w-3" />
        LOS
      </Badge>
    )
  }

  if (status === 'PowerFail') {
    return (
      <Badge variant="amber">
        <ZapOff className="h-3 w-3" />
        Energía
      </Badge>
    )
  }

  if (status === 'Offline') {
    return <Badge variant="secondary">Offline</Badge>
  }

  return (
    <Badge variant="emerald">
      <CheckCircle2 className="h-3 w-3" />
      Online
    </Badge>
  )
}

function AuthenticatedPhotoTile({
  photo,
  onFetchPhotoUrl,
  onDelete,
}: {
  photo: FieldPhoto
  onFetchPhotoUrl: (photoId: string) => Promise<string>
  onDelete: (photoId: string) => Promise<void>
}) {
  const [blobUrl, setBlobUrl] = React.useState<string | null>(null)
  const [isDeleting, setIsDeleting] = React.useState(false)

  React.useEffect(() => {
    let active = true
    let createdUrl: string | null = null

    void onFetchPhotoUrl(photo.id)
      .then((url) => {
        if (active) {
          createdUrl = url
          setBlobUrl(url)
        } else {
          URL.revokeObjectURL(url)
        }
      })
      .catch(() => {
        if (active) {
          setBlobUrl(null)
        }
      })

    return () => {
      active = false
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl)
      }
    }
  }, [onFetchPhotoUrl, photo.id])

  const sizeKb = Math.max(1, Math.round(photo.sizeBytes / 1024))

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-muted/25">
      <div className="relative aspect-[4/3] w-full bg-secondary/50">
        {blobUrl ? (
          <a href={blobUrl} target="_blank" rel="noreferrer">
            <img
              src={blobUrl}
              alt={photo.note || `Foto ${photo.category}`}
              className="h-full w-full object-cover"
            />
          </a>
        ) : (
          <div className="flex h-full w-full items-center justify-center text-muted-foreground">
            <ImageIcon className="h-6 w-6 animate-pulse" />
          </div>
        )}
        <div className="absolute left-2 top-2">
          <Badge variant="secondary">{photo.category}</Badge>
        </div>
        <button
          type="button"
          disabled={isDeleting}
          onClick={async () => {
            setIsDeleting(true)
            await onDelete(photo.id)
            setIsDeleting(false)
          }}
          title="Eliminar foto"
          aria-label="Eliminar foto"
          className="absolute right-2 top-2 flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-slate-950/75 text-white transition-colors hover:bg-rose-600"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="flex items-center justify-between gap-2 px-2.5 py-2 text-[11px]">
        <span className="truncate text-foreground">{photo.note || 'Sin nota'}</span>
        <span className="shrink-0 font-mono text-[10px] text-muted-foreground">{sizeKb} KB</span>
      </div>
    </div>
  )
}

export function NapDiagramPanel({
  diagram,
  technicalSheet,
  photos,
  traceResult,
  isLoading,
  isLoadingTrace,
  isSavingSheet,
  isUploadingPhoto,
  isMockMode,
  isMovingOnMap,
  refreshingOnuId,
  onClose,
  onChangeCapacity,
  onUpdateDetails,
  onSaveTechnicalSheet,
  onUploadPhoto,
  onFetchPhotoUrl,
  onDeletePhoto,
  onToggleMoveOnMap,
  onTraceUpstream,
  onClearTrace,
  onCreateTicket,
  onDeleteNap,
  onRefreshOnuSignal,
  onSimulateOutage,
}: NapDiagramPanelProps) {
  const [activeTab, setActiveTab] = React.useState<'ports' | 'interior' | 'photos'>('ports')
  const [isEditing, setIsEditing] = React.useState(false)
  const [confirmDelete, setConfirmDelete] = React.useState(false)
  const [editName, setEditName] = React.useState(diagram.name)
  const [editZone, setEditZone] = React.useState(diagram.zoneName)
  const [editCapacity, setEditCapacity] = React.useState(diagram.portCapacity)
  const [editNote, setEditNote] = React.useState(diagram.fieldNote ?? '')

  const [enclosureType, setEnclosureType] = React.useState<EnclosureType>(
    technicalSheet?.enclosureType ?? 'Nap',
  )
  const [physicalStatus, setPhysicalStatus] = React.useState<PhysicalCapacityStatus>(
    technicalSheet?.physicalCapacityStatus ?? 'ConEspacio',
  )
  const [freePassThrough, setFreePassThrough] = React.useState(
    technicalSheet?.freePassThroughStrands !== null &&
      technicalSheet?.freePassThroughStrands !== undefined
      ? String(technicalSheet.freePassThroughStrands)
      : '',
  )
  const [passThroughNote, setPassThroughNote] = React.useState(
    technicalSheet?.passThroughNote ?? '',
  )
  const [splitters, setSplitters] = React.useState<UpsertNapSplitterPayload[]>([])

  const [photoCategory, setPhotoCategory] = React.useState<FieldPhotoCategory>('Interior')
  const [photoNote, setPhotoNote] = React.useState('')
  const [isCompressing, setIsCompressing] = React.useState(false)
  const fileInputRef = React.useRef<HTMLInputElement | null>(null)

  React.useEffect(() => {
    setIsEditing(false)
    setConfirmDelete(false)
    setEditName(diagram.name)
    setEditZone(diagram.zoneName)
    setEditCapacity(diagram.portCapacity)
    setEditNote(diagram.fieldNote ?? '')
  }, [diagram.napId, diagram.name, diagram.zoneName, diagram.portCapacity, diagram.fieldNote])

  React.useEffect(() => {
    if (!technicalSheet) {
      return
    }
    setEnclosureType(technicalSheet.enclosureType)
    setPhysicalStatus(technicalSheet.physicalCapacityStatus)
    setFreePassThrough(
      technicalSheet.freePassThroughStrands !== null
        ? String(technicalSheet.freePassThroughStrands)
        : '',
    )
    setPassThroughNote(technicalSheet.passThroughNote ?? '')
    setSplitters(
      technicalSheet.splitters.map((s) => ({
        splitterType: s.splitterType,
        outputCount: s.outputCount,
        trunkFiberConnection: s.trunkFiberConnection,
        note: s.note,
      })),
    )
  }, [technicalSheet])

  const handleSaveSheet = async (event: React.FormEvent) => {
    event.preventDefault()
    const parsedStrands = freePassThrough.trim() === '' ? null : Number(freePassThrough)
    await onSaveTechnicalSheet({
      enclosureType,
      physicalCapacityStatus: physicalStatus,
      freePassThroughStrands:
        parsedStrands !== null && !Number.isNaN(parsedStrands) ? parsedStrands : null,
      passThroughNote: passThroughNote.trim() || null,
      splitters,
    })
  }

  const handleFileSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0]
    if (!selected) {
      return
    }
    try {
      setIsCompressing(true)
      const compressed = await compressFieldPhoto(selected, 1280, 0.75)
      await onUploadPhoto(compressed, photoCategory, photoNote.trim() || null)
      setPhotoNote('')
    } finally {
      setIsCompressing(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const usagePercent = Math.min(
    100,
    Math.round((diagram.occupiedPorts / diagram.portCapacity) * 100),
  )

  const subtitleParts = [
    diagram.zoneName,
    diagram.isManual ? 'Manual' : diagram.externalId,
  ].filter(Boolean)

  const handleSaveEdit = async (event: React.FormEvent) => {
    event.preventDefault()
    await onUpdateDetails({
      name: editName.trim(),
      zoneName: editZone.trim() || 'General',
      portCapacity: editCapacity,
      fieldNote: editNote.trim() || null,
    })
    setIsEditing(false)
  }

  const canDelete = diagram.occupiedPorts === 0

  return (
    <aside className="flex h-full w-full flex-col bg-card">
      <PanelHeader
        icon={Layers}
        title={diagram.name}
        subtitle={subtitleParts.join(' · ')}
        badge={
          <Badge variant={diagram.freePorts > 0 ? 'emerald' : 'crimson'}>
            {diagram.freePorts} libres
          </Badge>
        }
        onClose={onClose}
      />

      <div className="flex flex-wrap items-center gap-1.5 border-b border-border bg-muted/35 px-5 py-2.5">
        <Button
          size="sm"
          variant={isEditing ? 'default' : 'outline'}
          onClick={() => {
            setIsEditing((v) => !v)
            setConfirmDelete(false)
          }}
        >
          <Pencil className="h-3.5 w-3.5" />
          Editar
        </Button>
        <Button
          size="sm"
          variant={isMovingOnMap ? 'default' : 'outline'}
          onClick={onToggleMoveOnMap}
        >
          <Move className="h-3.5 w-3.5" />
          {isMovingOnMap ? 'Moviendo...' : 'Mover'}
        </Button>
        <Button
          size="sm"
          variant={traceResult?.targetNodeId === diagram.napId ? 'default' : 'outline'}
          disabled={isLoadingTrace}
          onClick={onTraceUpstream}
          title="Rastrear ruta aguas arriba hasta la OLT"
        >
          <GitBranch className="h-3.5 w-3.5" />
          Rastrear
        </Button>
        <Button size="sm" variant="outline" onClick={onCreateTicket}>
          <Ticket className="h-3.5 w-3.5 text-primary" />
          Ticket
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={!canDelete || isLoading}
          title={
            canDelete
              ? 'Eliminar caja NAP vacía'
              : 'No se puede eliminar mientras tenga clientes conectados'
          }
          onClick={() => setConfirmDelete((v) => !v)}
          className="ml-auto text-rose-600 hover:bg-rose-500/10 hover:text-rose-700 dark:text-rose-400"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>

      {traceResult && traceResult.targetNodeId === diagram.napId && (
        <div className="space-y-2 border-b border-amber-500/35 bg-amber-500/10 px-5 py-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-display inline-flex items-center gap-1.5 font-bold text-foreground">
              <GitBranch className="h-3.5 w-3.5 text-amber-500" />
              Origen (aguas arriba)
            </span>
            <Button size="sm" variant="ghost" className="h-6 px-2 text-[11px]" onClick={onClearTrace}>
              Limpiar
            </Button>
          </div>
          {traceResult.upstreamChain.length <= 1 ? (
            <p className="text-[11px] text-muted-foreground">
              Esta caja aún no tiene un cable de llegada vinculado.
            </p>
          ) : (
            <div className="flex flex-wrap items-center gap-1 text-[11px] font-medium text-foreground">
              {traceResult.upstreamChain.map((step, index) => (
                <React.Fragment key={`${step.nodeId}-${index}`}>
                  {index > 0 && (
                    <span className="font-mono text-[10px] text-amber-700 dark:text-amber-300">
                      → {step.routeType === 'Troncal' ? 'Troncal' : 'Dist.'}{' '}
                      {step.strandCount ? `${step.strandCount}H` : ''} →
                    </span>
                  )}
                  <span className="rounded-md border border-border bg-card px-1.5 py-0.5">
                    {step.nodeName}
                  </span>
                </React.Fragment>
              ))}
            </div>
          )}
          {traceResult.downstreamNodes.length > 0 && (
            <p className="text-[11px] text-muted-foreground">
              Aguas abajo ({traceResult.downstreamNodes.length}):{' '}
              <span className="font-medium text-foreground">
                {traceResult.downstreamNodes.map((d) => d.nodeName).join(', ')}
              </span>
            </p>
          )}
        </div>
      )}

      {confirmDelete && canDelete && (
        <div className="flex items-center justify-between gap-2 border-b border-rose-500/35 bg-rose-500/10 px-5 py-2.5 text-xs">
          <span className="font-medium text-rose-700 dark:text-rose-300">
            ¿Eliminar {diagram.name}?
          </span>
          <div className="flex items-center gap-1.5">
            <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>
              No
            </Button>
            <Button
              size="sm"
              variant="destructive"
              disabled={isLoading}
              onClick={() => void onDeleteNap()}
            >
              Eliminar
            </Button>
          </div>
        </div>
      )}

      {isEditing && (
        <form
          onSubmit={handleSaveEdit}
          className="space-y-3 border-b border-border bg-muted/45 px-5 py-3.5"
        >
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-muted-foreground">Nombre</label>
              <Input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                required
                className="h-8 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-muted-foreground">Zona</label>
              <Input
                value={editZone}
                onChange={(e) => setEditZone(e.target.value)}
                required
                className="h-8 text-xs"
              />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-muted-foreground">Capacidad</span>
            <div className="inline-flex rounded-lg border border-border bg-secondary/70 p-0.5">
              {[4, 8, 16, 32].map((cap) => (
                <button
                  key={cap}
                  type="button"
                  onClick={() => setEditCapacity(cap)}
                  className={cn(
                    'cursor-pointer rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold transition-all',
                    editCapacity === cap
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {cap}P
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-muted-foreground">Nota operativa</label>
            <Input
              value={editNote}
              onChange={(e) => setEditNote(e.target.value)}
              placeholder="Referencia de poste o llave"
              className="h-8 text-xs"
            />
          </div>

          <div className="flex justify-end gap-1.5">
            <Button type="button" size="sm" variant="ghost" onClick={() => setIsEditing(false)}>
              Cancelar
            </Button>
            <Button type="submit" size="sm" disabled={isLoading || !editName.trim()}>
              <Save className="h-3.5 w-3.5" />
              Guardar cambios
            </Button>
          </div>
        </form>
      )}

      <div className="border-b border-border bg-muted/25 px-5 py-2">
        <div className="grid grid-cols-3 rounded-xl border border-border bg-secondary/70 p-1">
          <button
            type="button"
            onClick={() => setActiveTab('ports')}
            className={cn(
              'inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold transition-all',
              activeTab === 'ports'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <Layers className="h-3.5 w-3.5" />
            Puertos
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('interior')}
            className={cn(
              'inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold transition-all',
              activeTab === 'interior'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <Box className="h-3.5 w-3.5" />
            Interior
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('photos')}
            className={cn(
              'inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold transition-all',
              activeTab === 'photos'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <Camera className="h-3.5 w-3.5" />
            Fotos ({photos.length})
          </button>
        </div>
      </div>

      {activeTab === 'ports' && (
      <div className="space-y-3 border-b border-border bg-muted/25 px-5 py-3.5">
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className="font-medium text-muted-foreground">Splitter</span>
            <span className="font-mono font-semibold text-foreground">
              {diagram.occupiedPorts}/{diagram.portCapacity}
            </span>
            <span className="font-mono text-[11px] text-muted-foreground">
              ({usagePercent}%)
            </span>
          </div>
          <div className="inline-flex rounded-lg border border-border bg-secondary/70 p-0.5">
            {[8, 16].map((capacity) => (
              <button
                key={capacity}
                type="button"
                disabled={isLoading}
                onClick={() => onChangeCapacity(capacity)}
                className={cn(
                  'cursor-pointer rounded-md px-2.5 py-1 font-mono text-[11px] font-semibold transition-all',
                  diagram.portCapacity === capacity
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {capacity}P
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-8 gap-1.5">
          {diagram.ports.map((port) => (
            <div
              key={port.portNumber}
              title={
                port.isOccupied
                  ? `P${port.portNumber}: ${port.customerName ?? 'Ocupado'} (${port.status ?? ''})`
                  : `P${port.portNumber}: Libre`
              }
              className={cn(
                'flex h-7 items-center justify-center rounded-md border font-mono text-[11px] font-semibold',
                getMatrixCellClass(port),
              )}
            >
              {port.portNumber}
            </div>
          ))}
        </div>

        {diagram.fieldNote && (
          <p className="rounded-lg bg-secondary/60 px-2.5 py-1.5 text-[11px] text-foreground">
            {diagram.fieldNote}
          </p>
        )}

        {diagram.latitude !== null && diagram.longitude !== null && (
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1 font-mono">
              <MapPin className="h-3 w-3 text-primary" />
              {diagram.latitude.toFixed(5)}, {diagram.longitude.toFixed(5)}
            </span>
            <span>Verde: activo · Borde: libre</span>
          </div>
        )}
      </div>
      )}

      <ScrollArea className="flex-1 px-5 py-4">
        {activeTab === 'interior' ? (
          <form onSubmit={handleSaveSheet} className="space-y-4">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">Tipo de caja</label>
                <select
                  value={enclosureType}
                  onChange={(e) => setEnclosureType(e.target.value as EnclosureType)}
                  className="h-9 w-full rounded-lg border border-input bg-card px-2.5 text-xs font-medium text-foreground"
                >
                  <option value="Nap">Caja NAP</option>
                  <option value="Mufla">Mufla</option>
                  <option value="CajaEmpalme">Caja de empalme</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">
                  Espacio físico
                </label>
                <select
                  value={physicalStatus}
                  onChange={(e) => setPhysicalStatus(e.target.value as PhysicalCapacityStatus)}
                  className="h-9 w-full rounded-lg border border-input bg-card px-2.5 text-xs font-medium text-foreground"
                >
                  <option value="ConEspacio">Con espacio</option>
                  <option value="AlLimite">Al límite</option>
                  <option value="Saturada">Saturada</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">
                  Hilos de paso libres
                </label>
                <Input
                  type="number"
                  min={0}
                  max={288}
                  value={freePassThrough}
                  onChange={(e) => setFreePassThrough(e.target.value)}
                  placeholder="Ej. 6"
                  className="font-mono text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">
                  Nota de fusiones
                </label>
                <Input
                  value={passThroughNote}
                  onChange={(e) => setPassThroughNote(e.target.value)}
                  placeholder="Bandeja 2 disponible"
                  className="text-xs"
                />
              </div>
            </div>

            <div className="space-y-2.5 rounded-xl border border-border bg-muted/25 p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">
                  Splitters internos ({splitters.length})
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setSplitters((prev) => [
                      ...prev,
                      {
                        splitterType: '1:8',
                        outputCount: 8,
                        trunkFiberConnection: null,
                        note: null,
                      },
                    ])
                  }
                >
                  <Plus className="h-3.5 w-3.5" />
                  Agregar splitter
                </Button>
              </div>

              {splitters.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Sin splitters registrados. Agrega los splitters físicos instalados dentro de esta
                  caja.
                </p>
              ) : (
                splitters.map((sp, index) => (
                  <div
                    key={index}
                    className="space-y-2 rounded-lg border border-border bg-card p-2.5"
                  >
                    <div className="flex items-center gap-2">
                      <select
                        value={sp.splitterType}
                        onChange={(e) => {
                          const nextType = e.target.value
                          const defaultOutputs =
                            nextType === '1:16' ? 16 : nextType === '1:4' ? 4 : 8
                          setSplitters((prev) =>
                            prev.map((item, idx) =>
                              idx === index
                                ? { ...item, splitterType: nextType, outputCount: defaultOutputs }
                                : item,
                            ),
                          )
                        }}
                        className="h-8 flex-1 rounded-md border border-input bg-card px-2 text-xs text-foreground"
                      >
                        <option value="1:4">1:4</option>
                        <option value="1:8">1:8</option>
                        <option value="1:16">1:16</option>
                        <option value="Desbalanceado">Desbalanceado</option>
                      </select>
                      <Input
                        type="number"
                        min={1}
                        max={64}
                        value={sp.outputCount}
                        onChange={(e) =>
                          setSplitters((prev) =>
                            prev.map((item, idx) =>
                              idx === index
                                ? { ...item, outputCount: Number(e.target.value) || 8 }
                                : item,
                            ),
                          )
                        }
                        className="h-8 w-16 font-mono text-xs"
                        title="Cantidad de salidas"
                      />
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-rose-500"
                        onClick={() =>
                          setSplitters((prev) => prev.filter((_, idx) => idx !== index))
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                    <Input
                      value={sp.trunkFiberConnection ?? ''}
                      onChange={(e) =>
                        setSplitters((prev) =>
                          prev.map((item, idx) =>
                            idx === index
                              ? { ...item, trunkFiberConnection: e.target.value }
                              : item,
                          ),
                        )
                      }
                      placeholder="Conexión al troncal (ej. Tubo 1 · Hilo Azul)"
                      className="h-8 text-xs"
                    />
                    <Input
                      value={sp.note ?? ''}
                      onChange={(e) =>
                        setSplitters((prev) =>
                          prev.map((item, idx) =>
                            idx === index ? { ...item, note: e.target.value } : item,
                          ),
                        )
                      }
                      placeholder="Nota corta (ej. 80/20 cascada hacia NAP-N02)"
                      className="h-8 text-xs"
                    />
                  </div>
                ))
              )}
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={isSavingSheet}>
              <Save className="h-4 w-4" />
              {isSavingSheet ? 'Guardando ficha técnica...' : 'Guardar ficha técnica'}
            </Button>
          </form>
        ) : activeTab === 'photos' ? (
          <div className="space-y-4">
            <div className="space-y-2.5 rounded-xl border border-border bg-muted/30 p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">
                  Subir evidencia fotográfica
                </span>
                <Badge variant={photos.length >= 5 ? 'crimson' : 'secondary'}>
                  {photos.length}/5 fotos
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={photoCategory}
                  onChange={(e) => setPhotoCategory(e.target.value as FieldPhotoCategory)}
                  className="h-8.5 rounded-lg border border-input bg-card px-2 text-xs text-foreground"
                >
                  <option value="Interior">Interior</option>
                  <option value="Exterior">Exterior</option>
                  <option value="Etiqueta">Etiqueta</option>
                </select>
                <Input
                  value={photoNote}
                  onChange={(e) => setPhotoNote(e.target.value)}
                  placeholder="Nota (opcional)"
                  className="h-8.5 text-xs"
                />
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/*"
                capture="environment"
                className="hidden"
                onChange={handleFileSelected}
              />

              <Button
                type="button"
                size="lg"
                className="w-full"
                disabled={photos.length >= 5 || isCompressing || isUploadingPhoto}
                onClick={() => fileInputRef.current?.click()}
              >
                <Camera className="h-4 w-4" />
                {isCompressing
                  ? 'Comprimiendo imagen...'
                  : isUploadingPhoto
                    ? 'Subiendo foto...'
                    : 'Tomar foto o elegir de galería'}
              </Button>
              <p className="text-[10px] text-muted-foreground">
                Se comprime automáticamente en tu dispositivo (máx. 1280 px, WebP/JPEG) antes de
                guardarla en el servidor local.
              </p>
            </div>

            {photos.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-muted/20 p-6 text-center">
                <ImageIcon className="mx-auto h-7 w-7 text-muted-foreground" />
                <p className="font-display mt-2 text-sm font-semibold text-foreground">
                  Sin fotos registradas
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Sube fotos del interior, bandeja de empalmes o etiquetado de la caja.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                {photos.map((photo) => (
                  <AuthenticatedPhotoTile
                    key={photo.id}
                    photo={photo}
                    onFetchPhotoUrl={onFetchPhotoUrl}
                    onDelete={onDeletePhoto}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
        <div className="space-y-3">
          {diagram.ports.map((port) => {
            const signalPercent = calculateSignalBarPercent(port.signal1310Dbm)
            return (
              <div
                key={port.portNumber}
                className={cn(
                  'rounded-xl border p-3.5 transition-colors',
                  getPortCardClass(port),
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-md border border-border bg-secondary font-mono text-xs font-bold text-foreground">
                      {port.portNumber}
                    </span>
                    {port.isOccupied ? (
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-foreground">
                          {port.customerName}
                        </p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {port.address || 'Sin dirección registrada'}
                        </p>
                      </div>
                    ) : (
                      <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                        Puerto libre para instalación
                      </span>
                    )}
                  </div>
                  {port.isOccupied && <OnuStatusBadge status={port.status} />}
                </div>

                {port.isOccupied && (
                  <div className="mt-3 space-y-2 border-t border-border/60 pt-2.5">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-muted-foreground">
                      <span className="text-foreground/90">{port.serialNumber}</span>
                      <span>PON {port.ponLocation}</span>
                      {port.sealNumber && <span>Precinto {port.sealNumber}</span>}
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between font-mono text-[11px]">
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 font-semibold',
                              port.signalQuality === 'Critical'
                                ? 'text-rose-600 dark:text-rose-400'
                                : port.signalQuality === 'Attenuated'
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-emerald-700 dark:text-emerald-400',
                            )}
                          >
                            <Activity className="h-3 w-3" />
                            Rx {formatOpticalPowerDbm(port.signal1310Dbm)}
                          </span>
                          {port.signal1490Dbm !== null && (
                            <span className="text-muted-foreground">
                              1490: {port.signal1490Dbm.toFixed(1)}
                            </span>
                          )}
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                          <div
                            className={cn(
                              'h-full rounded-full transition-all',
                              port.signalQuality === 'Critical'
                                ? 'bg-rose-500'
                                : port.signalQuality === 'Attenuated'
                                  ? 'bg-amber-500'
                                  : 'bg-emerald-500',
                            )}
                            style={{ width: `${signalPercent}%` }}
                          />
                        </div>
                      </div>

                      {port.onuExternalId && (
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-7 w-7 shrink-0"
                          title="Consultar señal en vivo"
                          disabled={refreshingOnuId === port.onuExternalId}
                          onClick={() => onRefreshOnuSignal(port.onuExternalId!)}
                        >
                          <RefreshCw
                            className={cn(
                              'h-3.5 w-3.5',
                              refreshingOnuId === port.onuExternalId && 'animate-spin text-primary',
                            )}
                          />
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )
          })}

          {diagram.unassignedPortOnus.length > 0 && (
            <div className="space-y-2.5 pt-2">
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">
                  ONUs en esta NAP sin puerto asignado
                </span>
                <Badge variant="amber">{diagram.unassignedPortOnus.length}</Badge>
              </div>
              {diagram.unassignedPortOnus.map((onu) => (
                <div
                  key={onu.onuExternalId ?? onu.serialNumber}
                  className="rounded-xl border border-amber-500/35 bg-amber-500/6 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-foreground">
                        {onu.customerName}
                      </p>
                      <p className="font-mono text-[11px] text-muted-foreground">
                        {onu.serialNumber}
                      </p>
                    </div>
                    <OnuStatusBadge status={onu.status} />
                  </div>
                  <div className="mt-2.5 flex items-center justify-between text-xs">
                    <span className="font-mono text-muted-foreground">
                      Rx {formatOpticalPowerDbm(onu.signal1310Dbm)}
                    </span>
                    {onu.onuExternalId && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-[11px]"
                        disabled={refreshingOnuId === onu.onuExternalId}
                        onClick={() => onRefreshOnuSignal(onu.onuExternalId!)}
                      >
                        <RefreshCw
                          className={cn(
                            'h-3 w-3',
                            refreshingOnuId === onu.onuExternalId && 'animate-spin',
                          )}
                        />
                        Medir en vivo
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        )}
      </ScrollArea>

      {isMockMode && (
        <div className="border-t border-border bg-muted/45 px-5 py-3.5">
          <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
            <ShieldAlert className="h-3.5 w-3.5 text-primary" />
            <span>Simulador de incidentes (Demo)</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Button
              variant="outline"
              size="sm"
              className="border-rose-500/40 text-rose-700 hover:bg-rose-500/10 dark:text-rose-300"
              onClick={() => onSimulateOutage(1)}
            >
              <Cable className="h-3.5 w-3.5" />
              Corte LOS
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="border-amber-500/40 text-amber-800 hover:bg-amber-500/10 dark:text-amber-300"
              onClick={() => onSimulateOutage(2)}
            >
              <ZapOff className="h-3.5 w-3.5" />
              Energía
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="border-emerald-500/40 text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-300"
              onClick={() => onSimulateOutage(0)}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Restaurar
            </Button>
          </div>
        </div>
      )}
    </aside>
  )
}
