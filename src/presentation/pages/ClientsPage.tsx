import * as React from 'react'
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  MapPin,
  RefreshCw,
  Search,
  Ticket,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import type { FtthUseCases } from '@/core/application/outside-plant/ftthUseCases'
import {
  formatOpticalPowerDbm,
  type OnuDirectoryItem,
  type OnuMapState,
  type OnuSignalHistory,
  type PagedOnuDirectory,
} from '@/core/domain/outside-plant/models'
import { Badge } from '@/presentation/design-system/components/badge'
import { Button } from '@/presentation/design-system/components/button'
import { Input } from '@/presentation/design-system/components/input'
import type { TicketDraftContext } from '@/presentation/features/tickets/TicketsPanel'
import type { MapDeepLinkTarget } from '@/presentation/navigation/useAppRouter'

interface ClientsPageProps {
  useCases: FtthUseCases
  onOpenOnMap: (target: MapDeepLinkTarget) => void
  onCreateTicketWithContext: (draft: TicketDraftContext) => void
}

function renderStateBadge(state: OnuMapState) {
  switch (state) {
    case 'Online':
      return <Badge variant="emerald">Online</Badge>
    case 'Degraded':
      return <Badge variant="amber">Degradada</Badge>
    case 'Los':
      return <Badge variant="crimson">LOS / Corte</Badge>
    case 'PowerFail':
      return <Badge variant="secondary">Power Fail</Badge>
    default:
      return <Badge variant="outline">Offline</Badge>
  }
}

export function ClientsPage({
  useCases,
  onOpenOnMap,
  onCreateTicketWithContext,
}: ClientsPageProps) {
  const [search, setSearch] = React.useState('')
  const [stateFilter, setStateFilter] = React.useState<'All' | OnuMapState>('All')
  const [page, setPage] = React.useState(1)
  const [directory, setDirectory] = React.useState<PagedOnuDirectory | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)

  const [historyModalOnu, setHistoryModalOnu] = React.useState<OnuDirectoryItem | null>(null)
  const [signalHistory, setSignalHistory] = React.useState<OnuSignalHistory | null>(null)
  const [isLoadingHistory, setIsLoadingHistory] = React.useState(false)
  const [isRefreshingSignal, setIsRefreshingSignal] = React.useState(false)

  const loadDirectory = React.useCallback(async () => {
    try {
      setIsLoading(true)
      const data = await useCases.listOnusDirectory({
        search: search.trim() || undefined,
        state: stateFilter === 'All' ? undefined : stateFilter,
        page,
        pageSize: 20,
      })
      setDirectory(data)
    } catch {
      toast.error('No se pudo cargar el directorio de clientes y ONUs.')
    } finally {
      setIsLoading(false)
    }
  }, [page, search, stateFilter, useCases])

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadDirectory()
    }, 200)
    return () => window.clearTimeout(timer)
  }, [loadDirectory])

  const openSignalHistory = async (onu: OnuDirectoryItem) => {
    setHistoryModalOnu(onu)
    setSignalHistory(null)
    try {
      setIsLoadingHistory(true)
      const history = await useCases.getOnuSignalHistory(onu.id, 7)
      setSignalHistory(history)
    } catch {
      toast.error('No se pudo cargar el historial de señal óptica.')
    } finally {
      setIsLoadingHistory(false)
    }
  }

  const handleRefreshModalSignal = async () => {
    if (!historyModalOnu) {
      return
    }
    try {
      setIsRefreshingSignal(true)
      const reading = await useCases.refreshOnuSignal(historyModalOnu.externalId)
      const history = await useCases.getOnuSignalHistory(historyModalOnu.id, 7)
      setSignalHistory(history)
      await loadDirectory()
      toast.success(
        `Señal actualizada: ${reading.signal1310Dbm?.toFixed(2) ?? '-'} dBm (${reading.status}).`,
      )
    } catch {
      toast.error('No se pudo consultar la señal en vivo.')
    } finally {
      setIsRefreshingSignal(false)
    }
  }

  return (
    <div className="w-full p-4 md:p-5 space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Buscar cliente, serie ONU, OLT o caja NAP..."
            className="pl-9 text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'All', label: 'Todos' },
              { id: 'Online', label: 'Online' },
              { id: 'Degraded', label: 'Degradadas' },
              { id: 'Los', label: 'LOS' },
              { id: 'PowerFail', label: 'Power Fail' },
            ] as const
          ).map((tab) => (
            <Button
              key={tab.id}
              size="sm"
              variant={stateFilter === tab.id ? 'default' : 'outline'}
              className="h-8 text-xs"
              onClick={() => {
                setStateFilter(tab.id)
                setPage(1)
              }}
            >
              {tab.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="md:hidden divide-y divide-border">
          {isLoading && !directory ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              Cargando clientes y ONUs...
            </div>
          ) : (directory?.items.length ?? 0) === 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              No se encontraron clientes con los filtros actuales.
            </div>
          ) : (
            directory?.items.map((onu) => (
              <div key={onu.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-foreground truncate">{onu.name}</p>
                    <p className="text-[11px] font-mono text-muted-foreground">
                      {onu.serialNumber}
                    </p>
                  </div>
                  {renderStateBadge(onu.mapState)}
                </div>

                {onu.address && (
                  <p className="text-xs text-muted-foreground line-clamp-1">{onu.address}</p>
                )}

                <div className="grid grid-cols-2 gap-2 rounded-xl bg-muted/40 p-2.5 text-[11px]">
                  <div>
                    <span className="text-muted-foreground block text-[10px]">Potencia Rx / Tx</span>
                    <span className="font-mono font-semibold text-foreground">
                      {formatOpticalPowerDbm(onu.signal1310Dbm)}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px]">OLT / NAP</span>
                    <span className="font-medium text-foreground truncate block">
                      {onu.napName ?? onu.oltName}
                      {onu.odbPort !== null ? ` · P${onu.odbPort}` : ''}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-0.5">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-9 text-xs"
                    onClick={() =>
                      onOpenOnMap({
                        onuId: onu.id,
                        napId: onu.latitude === null ? onu.napBoxId : undefined,
                        lat: onu.latitude,
                        lng: onu.longitude,
                      })
                    }
                  >
                    <MapPin className="h-3.5 w-3.5 mr-1 text-primary" />
                    Mapa
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="h-9 text-xs"
                    onClick={() => void openSignalHistory(onu)}
                  >
                    <Activity className="h-3.5 w-3.5 mr-1" />
                    Señal
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-9 text-xs"
                    onClick={() =>
                      onCreateTicketWithContext({
                        title: `Soporte cliente ${onu.name}`,
                        category: onu.mapState === 'Online' ? 'Revision' : 'Averia',
                        priority: onu.mapState === 'Los' ? 'Alta' : 'Media',
                        onuId: onu.id,
                        napBoxId: onu.napBoxId,
                        referenceLabel: `${onu.name} (${onu.serialNumber})`,
                        latitude: onu.latitude,
                        longitude: onu.longitude,
                      })
                    }
                  >
                    <Ticket className="h-3.5 w-3.5 mr-1" />
                    Ticket
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-muted/40 text-[11px] uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-semibold">Cliente / Dirección</th>
                <th className="px-4 py-3 font-semibold">Serie ONU</th>
                <th className="px-4 py-3 font-semibold">Estado</th>
                <th className="px-4 py-3 font-semibold">Potencia Rx / Tx</th>
                <th className="px-4 py-3 font-semibold">OLT / PON</th>
                <th className="px-4 py-3 font-semibold">Caja NAP</th>
                <th className="px-4 py-3 font-semibold text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading && !directory ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                    Cargando clientes y ONUs...
                  </td>
                </tr>
              ) : (directory?.items.length ?? 0) === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                    No se encontraron clientes con los filtros actuales.
                  </td>
                </tr>
              ) : (
                directory?.items.map((onu) => (
                  <tr key={onu.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-foreground">{onu.name}</p>
                      {onu.address && (
                        <p className="text-[11px] text-muted-foreground truncate max-w-[220px]">
                          {onu.address}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-muted-foreground">
                      {onu.serialNumber}
                    </td>
                    <td className="px-4 py-3">{renderStateBadge(onu.mapState)}</td>
                    <td className="px-4 py-3 font-mono text-[11px]">
                      <div>Rx: {formatOpticalPowerDbm(onu.signal1310Dbm)}</div>
                      <div className="text-muted-foreground">
                        Tx: {formatOpticalPowerDbm(onu.signal1490Dbm)}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-foreground">{onu.oltName}</p>
                      <p className="text-[11px] text-muted-foreground font-mono">
                        PON {onu.board}/{onu.port}:{onu.onuIndex}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      {onu.napName ? (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenOnMap({
                              napId: onu.napBoxId,
                              lat: onu.latitude,
                              lng: onu.longitude,
                            })
                          }
                          className="text-left hover:underline cursor-pointer"
                        >
                          <p className="font-medium text-primary">{onu.napName}</p>
                          {onu.odbPort !== null && (
                            <p className="text-[11px] text-muted-foreground">
                              Puerto {onu.odbPort}
                            </p>
                          )}
                        </button>
                      ) : (
                        <span className="text-muted-foreground">Sin asignar</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 px-2 text-[11px]"
                          title="Ver en mapa"
                          onClick={() =>
                            onOpenOnMap({
                              onuId: onu.id,
                              napId: onu.latitude === null ? onu.napBoxId : undefined,
                              lat: onu.latitude,
                              lng: onu.longitude,
                            })
                          }
                        >
                          <MapPin className="h-3.5 w-3.5 mr-1" />
                          Mapa
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          className="h-7 px-2 text-[11px]"
                          title="Historial de señal"
                          onClick={() => void openSignalHistory(onu)}
                        >
                          <Activity className="h-3.5 w-3.5 mr-1" />
                          Señal
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 px-2 text-[11px]"
                          title="Crear ticket"
                          onClick={() =>
                            onCreateTicketWithContext({
                              title: `Soporte cliente ${onu.name}`,
                              category: onu.mapState === 'Online' ? 'Revision' : 'Averia',
                              priority: onu.mapState === 'Los' ? 'Alta' : 'Media',
                              onuId: onu.id,
                              napBoxId: onu.napBoxId,
                              referenceLabel: `${onu.name} (${onu.serialNumber})`,
                              latitude: onu.latitude,
                              longitude: onu.longitude,
                            })
                          }
                        >
                          <Ticket className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {directory && (
          <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground">
            <span>
              Mostrando {directory.items.length} de {directory.totalCount} ONUs · Página{' '}
              {directory.page} de {directory.totalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                variant="outline"
                className="h-7 px-2"
                disabled={directory.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-7 px-2"
                disabled={directory.page >= directory.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {historyModalOnu && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-card shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <div>
                <h3 className="text-sm font-bold text-foreground">
                  Historial óptico · {historyModalOnu.name}
                </h3>
                <p className="text-xs text-muted-foreground font-mono">
                  {historyModalOnu.serialNumber} · {historyModalOnu.oltName} PON{' '}
                  {historyModalOnu.board}/{historyModalOnu.port}
                </p>
              </div>
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8"
                onClick={() => setHistoryModalOnu(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="p-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-border bg-muted/30 p-3">
                  <p className="text-[11px] text-muted-foreground">Última Rx (1310 nm)</p>
                  <p className="mt-1 text-base font-bold font-mono text-foreground">
                    {formatOpticalPowerDbm(historyModalOnu.signal1310Dbm)}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-muted/30 p-3">
                  <p className="text-[11px] text-muted-foreground">Última Tx (1490 nm)</p>
                  <p className="mt-1 text-base font-bold font-mono text-foreground">
                    {formatOpticalPowerDbm(historyModalOnu.signal1490Dbm)}
                  </p>
                </div>
              </div>

              {isLoadingHistory ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  Cargando lecturas de los últimos 7 días...
                </p>
              ) : !signalHistory || signalHistory.points.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  Aún no hay historial acumulado para esta ONU. Pulsa actualizar señal para
                  registrar la primera lectura.
                </p>
              ) : (
                <div className="max-h-56 overflow-y-auto rounded-xl border border-border divide-y divide-border">
                  {signalHistory.points
                    .slice()
                    .reverse()
                    .map((pt, idx) => (
                      <div
                        key={`${pt.recordedUtc}-${idx}`}
                        className="flex items-center justify-between px-3 py-2 text-xs"
                      >
                        <span className="text-muted-foreground">
                          {new Date(pt.recordedUtc).toLocaleString('es-PE')}
                        </span>
                        <span className="font-mono font-medium">
                          Rx {formatOpticalPowerDbm(pt.signal1310Dbm)} · Tx{' '}
                          {formatOpticalPowerDbm(pt.signal1490Dbm)}
                        </span>
                      </div>
                    ))}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void handleRefreshModalSignal()}
                  disabled={isRefreshingSignal}
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 mr-1.5 ${isRefreshingSignal ? 'animate-spin' : ''}`}
                  />
                  Consultar señal en vivo
                </Button>
                <Button size="sm" onClick={() => setHistoryModalOnu(null)}>
                  Cerrar
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
