import * as React from 'react'
import { ArrowRight, Link2, Route, Save } from 'lucide-react'
import type {
  FiberRoute,
  FiberRouteStrands,
  FiberStrandStatus,
  TopologyNodeOption,
  UpdateFiberRouteTopologyPayload,
  UpdateFiberStrandPayload,
} from '@/core/domain/outside-plant/models'
import { Badge } from '@/presentation/design-system/components/badge'
import { Button } from '@/presentation/design-system/components/button'
import { Input } from '@/presentation/design-system/components/input'
import { PanelHeader } from '@/presentation/design-system/components/panel-header'
import { ScrollArea } from '@/presentation/design-system/components/scroll-area'
import { cn } from '@/presentation/design-system/cn'

interface FiberRouteStrandsPanelProps {
  route: FiberRoute | null
  data: FiberRouteStrands | null
  allNodes: TopologyNodeOption[]
  isLoading: boolean
  isSaving: boolean
  onSaveChanges: (updates: UpdateFiberStrandPayload[]) => Promise<void>
  onSaveTopology: (routeId: string, payload: UpdateFiberRouteTopologyPayload) => Promise<void>
  onClose: () => void
}

const TIA598_HEX: Record<string, string> = {
  Azul: '#2563eb',
  Naranja: '#f97316',
  Verde: '#16a34a',
  'Marrón': '#92400e',
  Gris: '#64748b',
  Blanco: '#f8fafc',
  Rojo: '#dc2626',
  Negro: '#0f172a',
  Amarillo: '#eab308',
  Violeta: '#7c3aed',
  Rosa: '#ec4899',
  Aqua: '#06b6d4',
}

export function FiberRouteStrandsPanel({
  route,
  data,
  allNodes,
  isLoading,
  isSaving,
  onSaveChanges,
  onSaveTopology,
  onClose,
}: FiberRouteStrandsPanelProps) {
  const [filter, setFilter] = React.useState<FiberStrandStatus | 'All'>('All')
  const [isLinking, setIsLinking] = React.useState(false)
  const [linkRouteType, setLinkRouteType] = React.useState<'Troncal' | 'Distribucion'>(
    route?.routeType === 'Troncal' ? 'Troncal' : 'Distribucion',
  )
  const [linkOriginKey, setLinkOriginKey] = React.useState('')
  const [linkTargetKey, setLinkTargetKey] = React.useState('')
  const [linkParentRef, setLinkParentRef] = React.useState('')
  const [drafts, setDrafts] = React.useState<
    Record<number, { status: FiberStrandStatus; usedByNote: string }>
  >({})

  React.useEffect(() => {
    setDrafts({})
    setIsLinking(false)
    if (route) {
      setLinkRouteType(route.routeType === 'Troncal' ? 'Troncal' : 'Distribucion')
      setLinkOriginKey(
        route.originNodeType && route.originNodeId
          ? `${route.originNodeType}:${route.originNodeId}`
          : '',
      )
      setLinkTargetKey(
        route.targetNodeType && route.targetNodeId
          ? `${route.targetNodeType}:${route.targetNodeId}`
          : '',
      )
      setLinkParentRef(route.parentCableReference ?? '')
    }
  }, [route])

  const validOrigins = React.useMemo(
    () =>
      allNodes.filter((n) =>
        linkRouteType === 'Troncal' ? n.nodeType !== 'NapBox' : n.nodeType !== 'Olt',
      ),
    [allNodes, linkRouteType],
  )

  const validTargets = React.useMemo(
    () =>
      allNodes.filter((n) =>
        linkRouteType === 'Troncal'
          ? n.nodeType === 'Cabinet' || n.nodeType === 'Mufla'
          : n.nodeType === 'NapBox' || n.nodeType === 'Mufla',
      ),
    [allNodes, linkRouteType],
  )

  const handleSaveLink = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!route) {
      return
    }
    const origin = validOrigins.find((n) => `${n.nodeType}:${n.id}` === linkOriginKey)
    const target = validTargets.find((n) => `${n.nodeType}:${n.id}` === linkTargetKey)
    if (!origin || !target) {
      return
    }
    const safeStrands =
      linkRouteType === 'Troncal'
        ? route.strandCount === 96 || route.strandCount === 48 || route.strandCount === 24
          ? route.strandCount
          : 48
        : route.strandCount === 12 || route.strandCount === 24
          ? route.strandCount
          : 12

    await onSaveTopology(route.id, {
      routeType: linkRouteType,
      strandCount: safeStrands,
      originNodeType: origin.nodeType,
      originNodeId: origin.id,
      targetNodeType: target.nodeType,
      targetNodeId: target.id,
      usedStrandCount: route.usedStrandCount,
      parentCableReference: linkParentRef.trim() || null,
    })
    setIsLinking(false)
  }

  const pendingUpdates = React.useMemo(() => {
    if (!data) {
      return []
    }
    const list: UpdateFiberStrandPayload[] = []
    for (const [numKey, draft] of Object.entries(drafts)) {
      const strandNumber = Number(numKey)
      const original = data.strands.find((s) => s.strandNumber === strandNumber)
      if (!original) {
        continue
      }
      if (
        original.status !== draft.status ||
        (original.usedByNote ?? '') !== draft.usedByNote
      ) {
        list.push({
          strandNumber,
          status: draft.status,
          usedByNote: draft.usedByNote.trim() || null,
        })
      }
    }
    return list
  }, [data, drafts])

  const handleSave = async () => {
    if (pendingUpdates.length === 0) {
      return
    }
    await onSaveChanges(pendingUpdates)
    setDrafts({})
  }

  const filteredStrands = React.useMemo(() => {
    if (!data) {
      return []
    }
    return data.strands.filter((s) => {
      const currentStatus = drafts[s.strandNumber]?.status ?? s.status
      return filter === 'All' || currentStatus === filter
    })
  }, [data, drafts, filter])

  return (
    <aside className="flex h-full w-full flex-col bg-card">
      <PanelHeader
        icon={Route}
        title={data?.routeName ?? 'Hilos de fibra'}
        subtitle={
          data
            ? `${data.routeType} · ${data.strandCount} hilos (código TIA-598)`
            : 'Cargando hilos de la ruta...'
        }
        badge={data ? <Badge variant="emerald">{data.freeCount} libres</Badge> : undefined}
        onClose={onClose}
      />

      {route && (
        <div className="space-y-2 border-b border-border bg-muted/35 px-5 py-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            {route.isLinked ? (
              <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-foreground">
                <span className="truncate">{route.originNodeName ?? 'Origen'}</span>
                <ArrowRight className="h-3 w-3 shrink-0 text-primary" />
                <span className="truncate">{route.targetNodeName ?? 'Destino'}</span>
              </span>
            ) : (
              <Badge variant="amber">Sin vincular</Badge>
            )}
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsLinking((v) => !v)}
            >
              <Link2 className="h-3.5 w-3.5 text-primary" />
              {route.isLinked ? 'Editar enlace' : 'Vincular nodos'}
            </Button>
          </div>
          {route.parentCableReference && (
            <p className="font-mono text-[11px] text-muted-foreground">
              Derivado de: {route.parentCableReference}
            </p>
          )}
          {isLinking && (
            <form onSubmit={handleSaveLink} className="space-y-2 rounded-lg border border-border bg-card p-2.5">
              <div className="grid grid-cols-2 gap-1.5">
                {(['Troncal', 'Distribucion'] as const).map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => {
                      setLinkRouteType(kind)
                      setLinkOriginKey('')
                      setLinkTargetKey('')
                    }}
                    className={cn(
                      'cursor-pointer rounded-md py-1 text-[11px] font-semibold',
                      linkRouteType === kind
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-secondary text-muted-foreground',
                    )}
                  >
                    {kind === 'Troncal' ? 'Troncal' : 'Distribución'}
                  </button>
                ))}
              </div>
              <select
                value={linkOriginKey}
                onChange={(e) => setLinkOriginKey(e.target.value)}
                required
                className="h-8 w-full rounded-md border border-input bg-card px-2 text-xs text-foreground"
              >
                <option value="">Origen...</option>
                {validOrigins.map((n) => (
                  <option key={`${n.nodeType}:${n.id}`} value={`${n.nodeType}:${n.id}`}>
                    [{n.nodeType}] {n.name}
                  </option>
                ))}
              </select>
              <select
                value={linkTargetKey}
                onChange={(e) => setLinkTargetKey(e.target.value)}
                required
                className="h-8 w-full rounded-md border border-input bg-card px-2 text-xs text-foreground"
              >
                <option value="">Destino...</option>
                {validTargets.map((n) => (
                  <option key={`${n.nodeType}:${n.id}`} value={`${n.nodeType}:${n.id}`}>
                    [{n.nodeType}] {n.name}
                  </option>
                ))}
              </select>
              <Input
                value={linkParentRef}
                onChange={(e) => setLinkParentRef(e.target.value)}
                placeholder="Hilo/tubo padre (opcional)"
                className="h-8 text-xs"
              />
              <div className="flex justify-end gap-1.5">
                <Button type="button" size="sm" variant="ghost" onClick={() => setIsLinking(false)}>
                  Cancelar
                </Button>
                <Button type="submit" size="sm" disabled={isSaving || !linkOriginKey || !linkTargetKey}>
                  Guardar vínculo
                </Button>
              </div>
            </form>
          )}
        </div>
      )}

      {data && (
        <div className="space-y-3 border-b border-border bg-muted/25 px-5 py-3">
          <div className="grid grid-cols-4 gap-1.5 text-center">
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 py-1.5">
              <p className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
                {data.freeCount}
              </p>
              <p className="text-[10px] text-muted-foreground">Libres</p>
            </div>
            <div className="rounded-lg border border-primary/30 bg-primary/10 py-1.5">
              <p className="font-mono text-xs font-bold text-primary">{data.occupiedCount}</p>
              <p className="text-[10px] text-muted-foreground">Ocupados</p>
            </div>
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 py-1.5">
              <p className="font-mono text-xs font-bold text-amber-700 dark:text-amber-300">
                {data.reservedCount}
              </p>
              <p className="text-[10px] text-muted-foreground">Reserv.</p>
            </div>
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 py-1.5">
              <p className="font-mono text-xs font-bold text-rose-700 dark:text-rose-300">
                {data.damagedCount}
              </p>
              <p className="text-[10px] text-muted-foreground">Dañados</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                { id: 'All', label: 'Todos' },
                { id: 'Libre', label: 'Libres' },
                { id: 'Ocupado', label: 'Ocupados' },
                { id: 'Reservado', label: 'Reservados' },
                { id: 'Danado', label: 'Dañados' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={cn(
                  'cursor-pointer rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors',
                  filter === item.id
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-secondary/70 text-muted-foreground hover:text-foreground',
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <ScrollArea className="flex-1 px-5 py-3.5">
        {isLoading || !data ? (
          <div className="p-6 text-center text-xs text-muted-foreground">
            Cargando hilos de la ruta...
          </div>
        ) : (
          <div className="space-y-2">
            {filteredStrands.map((strand) => {
              const current = drafts[strand.strandNumber] ?? {
                status: strand.status,
                usedByNote: strand.usedByNote ?? '',
              }
              const hex = TIA598_HEX[strand.colorName] ?? '#64748b'

              return (
                <div
                  key={strand.id}
                  className="space-y-2 rounded-xl border border-border bg-muted/25 p-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-full border border-slate-400/60 shadow-sm"
                        style={{ backgroundColor: hex }}
                      />
                      <span className="font-mono text-xs font-bold text-foreground">
                        H{strand.strandNumber}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        Tubo {strand.bufferTubeNumber} · {strand.colorName}
                      </span>
                    </div>

                    <select
                      value={current.status}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [strand.strandNumber]: {
                            ...current,
                            status: e.target.value as FiberStrandStatus,
                          },
                        }))
                      }
                      className="h-7 rounded-md border border-input bg-card px-2 text-[11px] font-semibold text-foreground"
                    >
                      <option value="Libre">Libre</option>
                      <option value="Ocupado">Ocupado</option>
                      <option value="Reservado">Reservado</option>
                      <option value="Danado">Dañado</option>
                    </select>
                  </div>

                  <Input
                    value={current.usedByNote}
                    onChange={(e) =>
                      setDrafts((prev) => ({
                        ...prev,
                        [strand.strandNumber]: {
                          ...current,
                          usedByNote: e.target.value,
                        },
                      }))
                    }
                    placeholder="Uso o destino (ej. Alimenta NAP-N02-B)"
                    className="h-7.5 text-xs"
                  />
                </div>
              )
            })}
          </div>
        )}
      </ScrollArea>

      {pendingUpdates.length > 0 && (
        <div className="border-t border-border bg-muted/40 px-5 py-3">
          <Button
            size="lg"
            className="w-full"
            disabled={isSaving}
            onClick={() => void handleSave()}
          >
            <Save className="h-4 w-4" />
            {isSaving
              ? 'Guardando hilos...'
              : `Guardar ${pendingUpdates.length} cambio(s)`}
          </Button>
        </div>
      )}
    </aside>
  )
}
