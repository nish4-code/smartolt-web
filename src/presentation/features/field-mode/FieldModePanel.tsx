import * as React from 'react'
import {
  CheckCircle2,
  HardHat,
  LocateFixed,
  PackagePlus,
  Route,
  Ruler,
  Trash2,
  Undo2,
} from 'lucide-react'
import type {
  TopologyNodeOption,
  TopologyNodeType,
} from '@/core/domain/outside-plant/models'
import { Badge } from '@/presentation/design-system/components/badge'
import { Button } from '@/presentation/design-system/components/button'
import { Input } from '@/presentation/design-system/components/input'
import { PanelHeader } from '@/presentation/design-system/components/panel-header'
import { ScrollArea } from '@/presentation/design-system/components/scroll-area'
import { Switch } from '@/presentation/design-system/components/switch'
import { cn } from '@/presentation/design-system/cn'

export type FieldSubMode = 'reserve' | 'fiber'

export interface FiberDraftSubmission {
  name: string
  strandCount: number
  routeType: 'Troncal' | 'Distribucion'
  originNode: TopologyNodeOption
  targetNode: TopologyNodeOption
  parentCableReference: string | null
}

interface FieldModePanelProps {
  subMode: FieldSubMode
  latitude: string
  longitude: string
  fiberRouteType: 'Troncal' | 'Distribucion'
  fiberStrandCount: number
  validOriginNodes: TopologyNodeOption[]
  validTargetNodes: TopologyNodeOption[]
  selectedOriginNode: TopologyNodeOption | null
  selectedTargetNode: TopologyNodeOption | null
  fiberPoints: [number, number][]
  snapToStreets: boolean
  fiberDistanceMeters: number
  isSnappingRoute: boolean
  isSaving: boolean
  onChangeSubMode: (mode: FieldSubMode) => void
  onChangeFiberRouteType: (routeType: 'Troncal' | 'Distribucion') => void
  onChangeFiberStrandCount: (strands: number) => void
  onSelectOriginNode: (node: TopologyNodeOption | null) => void
  onSelectTargetNode: (node: TopologyNodeOption | null) => void
  onChangeSnapToStreets: (enabled: boolean) => void
  onChangeLatitude: (value: string) => void
  onChangeLongitude: (value: string) => void
  onUseCurrentGps: () => void
  onUndoFiberPoint: () => void
  onClearFiberPoints: () => void
  onRegisterReserve: (label: string, meters: number, note: string) => Promise<void>
  onSaveFiberRoute: (submission: FiberDraftSubmission) => Promise<void>
  onClose: () => void
}

function formatNodeTypeShort(type: TopologyNodeType): string {
  switch (type) {
    case 'Olt':
      return 'OLT'
    case 'Cabinet':
      return 'Gabinete'
    case 'Mufla':
      return 'Mufla'
    case 'NapBox':
      return 'NAP'
  }
}

export function FieldModePanel({
  subMode,
  latitude,
  longitude,
  fiberRouteType,
  fiberStrandCount,
  validOriginNodes,
  validTargetNodes,
  selectedOriginNode,
  selectedTargetNode,
  fiberPoints,
  snapToStreets,
  fiberDistanceMeters,
  isSnappingRoute,
  isSaving,
  onChangeSubMode,
  onChangeFiberRouteType,
  onChangeFiberStrandCount,
  onSelectOriginNode,
  onSelectTargetNode,
  onChangeSnapToStreets,
  onChangeLatitude,
  onChangeLongitude,
  onUseCurrentGps,
  onUndoFiberPoint,
  onClearFiberPoints,
  onRegisterReserve,
  onSaveFiberRoute,
  onClose,
}: FieldModePanelProps) {
  const [label, setLabel] = React.useState('RES-P042')
  const [meters, setMeters] = React.useState('50')
  const [note, setNote] = React.useState('')

  const [routeName, setRouteName] = React.useState('')
  const [parentRef, setParentRef] = React.useState('')

  const strandOptions = fiberRouteType === 'Troncal' ? [24, 48, 96] : [12, 24]

  const handleReserveSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    await onRegisterReserve(label.trim(), Number(meters) || 50, note.trim())
    setNote('')
  }

  const handleFiberSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!selectedOriginNode || !selectedTargetNode) {
      return
    }

    const fallbackName = `${fiberRouteType === 'Troncal' ? 'Troncal' : 'Distribución'} ${selectedOriginNode.name} - ${selectedTargetNode.name} ${fiberStrandCount}H`
    await onSaveFiberRoute({
      name: routeName.trim() || fallbackName,
      strandCount: fiberStrandCount,
      routeType: fiberRouteType,
      originNode: selectedOriginNode,
      targetNode: selectedTargetNode,
      parentCableReference: parentRef.trim() || null,
    })
    setRouteName('')
    setParentRef('')
  }

  return (
    <aside className="flex h-full w-full flex-col bg-card">
      <PanelHeader
        icon={HardHat}
        title="Herramientas de campo"
        subtitle={
          subMode === 'reserve'
            ? 'Registra reservas tocando un poste o usando tu GPS'
            : 'Trazado guiado respetando la jerarquía FTTH'
        }
        onClose={onClose}
      />

      <div className="border-b border-border bg-muted/25 px-5 py-3">
        <div className="grid grid-cols-2 rounded-xl border border-border bg-secondary/70 p-1">
          <button
            type="button"
            onClick={() => onChangeSubMode('reserve')}
            className={cn(
              'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-all',
              subMode === 'reserve'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <PackagePlus className="h-3.5 w-3.5" />
            Reserva cable
          </button>
          <button
            type="button"
            onClick={() => onChangeSubMode('fiber')}
            className={cn(
              'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-all',
              subMode === 'fiber'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <Route className="h-3.5 w-3.5" />
            Trazar fibra
          </button>
        </div>
      </div>

      <ScrollArea className="flex-1 px-5 py-4">
        {subMode === 'reserve' ? (
          <form onSubmit={handleReserveSubmit} className="space-y-4">
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="w-full"
              onClick={onUseCurrentGps}
            >
              <LocateFixed className="h-4 w-4 text-primary" />
              Capturar mi ubicación GPS
            </Button>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">Latitud</label>
                <Input
                  value={latitude}
                  onChange={(e) => onChangeLatitude(e.target.value)}
                  className="font-mono text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">Longitud</label>
                <Input
                  value={longitude}
                  onChange={(e) => onChangeLongitude(e.target.value)}
                  className="font-mono text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">Etiqueta</label>
                <Input
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="RES-P042"
                  className="font-mono text-xs"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">Metros</label>
                <Input
                  type="number"
                  min={10}
                  max={500}
                  value={meters}
                  onChange={(e) => setMeters(e.target.value)}
                  className="font-mono text-xs"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">Nota operativa</label>
              <Input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Poste metálico frente a parque"
              />
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={isSaving}>
              <PackagePlus className="h-4 w-4" />
              {isSaving ? 'Guardando...' : 'Registrar reserva de cable'}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleFiberSubmit} className="space-y-4">
            <div className="space-y-3 rounded-xl border border-border bg-muted/30 p-3.5">
              <div className="flex items-center justify-between">
                <span className="font-display text-xs font-bold text-foreground">
                  Paso 1: Tipo y calibre
                </span>
                <Badge variant="default">
                  {fiberRouteType === 'Troncal' ? 'OLT / Gab → Gab / Mufla' : 'Gab / Mufla → NAP'}
                </Badge>
              </div>

              <div className="grid grid-cols-2 rounded-lg border border-border bg-secondary/70 p-0.5">
                {(['Troncal', 'Distribucion'] as const).map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => onChangeFiberRouteType(kind)}
                    className={cn(
                      'cursor-pointer rounded-md py-1.5 text-xs font-semibold transition-all',
                      fiberRouteType === kind
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {kind === 'Troncal' ? 'Troncal' : 'Distribución'}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Calibre estándar</span>
                <div className="inline-flex rounded-lg border border-border bg-secondary/70 p-0.5">
                  {strandOptions.map((strands) => (
                    <button
                      key={strands}
                      type="button"
                      onClick={() => onChangeFiberStrandCount(strands)}
                      className={cn(
                        'cursor-pointer rounded-md px-2.5 py-1 font-mono text-xs font-semibold transition-all',
                        fiberStrandCount === strands
                          ? 'bg-primary text-primary-foreground shadow-sm'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {strands}H
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-border bg-muted/30 p-3.5">
              <div className="flex items-center justify-between">
                <span className="font-display text-xs font-bold text-foreground">
                  Paso 2: Nodo de origen
                </span>
                {selectedOriginNode ? (
                  <Badge variant="emerald">
                    <CheckCircle2 className="h-3 w-3" />
                    Listo
                  </Badge>
                ) : (
                  <Badge variant="amber">Haz clic en el mapa</Badge>
                )}
              </div>
              <select
                value={selectedOriginNode ? `${selectedOriginNode.nodeType}:${selectedOriginNode.id}` : ''}
                onChange={(e) => {
                  const found = validOriginNodes.find(
                    (n) => `${n.nodeType}:${n.id}` === e.target.value,
                  )
                  onSelectOriginNode(found ?? null)
                }}
                className="h-9 w-full rounded-lg border border-input bg-card px-2.5 text-xs text-foreground"
              >
                <option value="">Selecciona origen en mapa o lista...</option>
                {validOriginNodes.map((n) => (
                  <option key={`${n.nodeType}:${n.id}`} value={`${n.nodeType}:${n.id}`}>
                    [{formatNodeTypeShort(n.nodeType)}] {n.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2.5 rounded-xl border border-border bg-muted/30 p-3.5">
              <div className="flex items-center justify-between">
                <span className="font-display text-xs font-bold text-foreground">
                  Paso 3: Recorrido por postes
                </span>
                <Badge variant="secondary">{fiberPoints.length} vértices</Badge>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border bg-card/80 px-3 py-2">
                <span className="text-xs font-medium text-foreground">Ajustar a calles (OSRM)</span>
                <Switch checked={snapToStreets} onCheckedChange={onChangeSnapToStreets} />
              </div>

              {fiberPoints.length >= 2 && (
                <p className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-foreground">
                  <Ruler className="h-3.5 w-3.5 text-primary" />
                  {isSnappingRoute
                    ? 'Calculando recorrido por calle...'
                    : `${fiberDistanceMeters} m ${snapToStreets ? 'por calle' : 'en línea recta'}`}
                </p>
              )}

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={fiberPoints.length === 0}
                  onClick={onUndoFiberPoint}
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  Deshacer poste
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={fiberPoints.length === 0}
                  onClick={onClearFiberPoints}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Limpiar
                </Button>
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-border bg-muted/30 p-3.5">
              <div className="flex items-center justify-between">
                <span className="font-display text-xs font-bold text-foreground">
                  Paso 4: Nodo de destino
                </span>
                {selectedTargetNode ? (
                  <Badge variant="emerald">
                    <CheckCircle2 className="h-3 w-3" />
                    Listo
                  </Badge>
                ) : (
                  <Badge variant="secondary">Selecciona destino</Badge>
                )}
              </div>
              <select
                value={selectedTargetNode ? `${selectedTargetNode.nodeType}:${selectedTargetNode.id}` : ''}
                onChange={(e) => {
                  const found = validTargetNodes.find(
                    (n) => `${n.nodeType}:${n.id}` === e.target.value,
                  )
                  onSelectTargetNode(found ?? null)
                }}
                disabled={!selectedOriginNode}
                className="h-9 w-full rounded-lg border border-input bg-card px-2.5 text-xs text-foreground disabled:opacity-50"
              >
                <option value="">Selecciona destino en mapa o lista...</option>
                {validTargetNodes.map((n) => (
                  <option key={`${n.nodeType}:${n.id}`} value={`${n.nodeType}:${n.id}`}>
                    [{formatNodeTypeShort(n.nodeType)}] {n.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Input
                value={routeName}
                onChange={(e) => setRouteName(e.target.value)}
                placeholder="Nombre de la ruta (opcional, se autogenera)"
                className="text-xs"
              />
              <Input
                value={parentRef}
                onChange={(e) => setParentRef(e.target.value)}
                placeholder="Hilo / tubo del cable padre (ej. Tubo 1 · Hilo Verde)"
                className="text-xs"
              />
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={isSaving || !selectedOriginNode || !selectedTargetNode}
            >
              <Route className="h-4 w-4" />
              {isSaving ? 'Guardando tramo...' : 'Guardar tramo de fibra'}
            </Button>
          </form>
        )}
      </ScrollArea>
    </aside>
  )
}
