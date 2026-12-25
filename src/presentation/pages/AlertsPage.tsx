import * as React from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  MapPin,
  RefreshCw,
  Ticket,
} from 'lucide-react'
import { toast } from 'sonner'
import type { FtthUseCases } from '@/core/application/outside-plant/ftthUseCases'
import {
  normalizeOutageCause,
  type MassOutageAlert,
} from '@/core/domain/outside-plant/models'
import { Badge } from '@/presentation/design-system/components/badge'
import { Button } from '@/presentation/design-system/components/button'
import type { TicketDraftContext } from '@/presentation/features/tickets/TicketsPanel'
import type { MapDeepLinkTarget } from '@/presentation/navigation/useAppRouter'

interface AlertsPageProps {
  useCases: FtthUseCases
  onOpenOnMap: (target: MapDeepLinkTarget) => void
  onCreateTicketWithContext: (draft: TicketDraftContext) => void
}

export function AlertsPage({
  useCases,
  onOpenOnMap,
  onCreateTicketWithContext,
}: AlertsPageProps) {
  const [alerts, setAlerts] = React.useState<MassOutageAlert[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [statusFilter, setStatusFilter] = React.useState<'all' | 'active' | 'resolved'>('all')
  const [scopeFilter, setScopeFilter] = React.useState<'ALL' | 'PON' | 'NAP' | 'OLT'>('ALL')

  const loadAlerts = React.useCallback(async () => {
    try {
      setIsLoading(true)
      const list = await useCases.listAlerts(true)
      setAlerts(list)
    } catch {
      toast.error('No se pudieron cargar las alertas de red.')
    } finally {
      setIsLoading(false)
    }
  }, [useCases])

  React.useEffect(() => {
    void loadAlerts()
  }, [loadAlerts])

  const filteredAlerts = React.useMemo(() => {
    return alerts.filter((alert) => {
      if (statusFilter === 'active' && !alert.isActive) {
        return false
      }
      if (statusFilter === 'resolved' && alert.isActive) {
        return false
      }
      if (scopeFilter !== 'ALL' && alert.scope.toUpperCase() !== scopeFilter) {
        return false
      }
      return true
    })
  }, [alerts, scopeFilter, statusFilter])

  const activeCount = alerts.filter((a) => a.isActive).length
  const resolvedCount = alerts.length - activeCount

  return (
    <div className="w-full p-4 md:p-5 space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant={statusFilter === 'all' ? 'default' : 'outline'}
            className="h-8 text-xs"
            onClick={() => setStatusFilter('all')}
          >
            Todas ({alerts.length})
          </Button>
          <Button
            size="sm"
            variant={statusFilter === 'active' ? 'destructive' : 'outline'}
            className="h-8 text-xs"
            onClick={() => setStatusFilter('active')}
          >
            Activas ({activeCount})
          </Button>
          <Button
            size="sm"
            variant={statusFilter === 'resolved' ? 'secondary' : 'outline'}
            className="h-8 text-xs"
            onClick={() => setStatusFilter('resolved')}
          >
            Históricas ({resolvedCount})
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['ALL', 'PON', 'NAP', 'OLT'] as const).map((scope) => (
            <Button
              key={scope}
              size="sm"
              variant={scopeFilter === scope ? 'secondary' : 'ghost'}
              className="h-8 text-xs"
              onClick={() => setScopeFilter(scope)}
            >
              {scope === 'ALL' ? 'Todo alcance' : scope}
            </Button>
          ))}
          <Button
            size="sm"
            variant="outline"
            className="h-8 text-xs"
            disabled={isLoading}
            onClick={() => void loadAlerts()}
          >
            <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${isLoading ? 'animate-spin' : ''}`} />
            Actualizar
          </Button>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card divide-y divide-border overflow-hidden">
        {isLoading && alerts.length === 0 ? (
          <div className="p-10 text-center text-xs text-muted-foreground">
            Cargando historial de alertas de red...
          </div>
        ) : filteredAlerts.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <CheckCircle2 className="h-8 w-8 mx-auto text-emerald-500" />
            <p className="text-sm font-semibold text-foreground">Sin alertas en esta vista</p>
            <p className="text-xs text-muted-foreground">
              No hay registros de caídas masivas que coincidan con el filtro seleccionado.
            </p>
          </div>
        ) : (
          filteredAlerts.map((alert) => {
            const cause = normalizeOutageCause(alert.cause)
            const isFiberCut = cause === 'FiberCutLos'
            return (
              <div
                key={alert.id}
                className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 hover:bg-muted/30 transition-colors"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {alert.isActive ? (
                      <Badge variant={isFiberCut ? 'crimson' : 'amber'}>
                        <AlertTriangle className="h-3 w-3 mr-1" />
                        Activa
                      </Badge>
                    ) : (
                      <Badge variant="emerald">Resuelta</Badge>
                    )}
                    <Badge variant="outline">{alert.scope}</Badge>
                    <Badge variant="secondary">
                      {isFiberCut ? 'Corte de fibra (LOS)' : 'Corte eléctrico (Power Fail)'}
                    </Badge>
                    <span className="text-sm font-bold text-foreground truncate">
                      {alert.referenceName}
                    </span>
                  </div>

                  <p className="text-xs text-muted-foreground">
                    Impacto: <strong className="text-foreground">{alert.affectedOnus}</strong> de{' '}
                    {alert.totalOnus} ONUs · Detectada:{' '}
                    {new Date(alert.detectedUtc).toLocaleString('es-PE')}
                    {alert.resolvedUtc
                      ? ` · Resuelta: ${new Date(alert.resolvedUtc).toLocaleString('es-PE')}`
                      : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs"
                    onClick={() =>
                      alert.scope === 'NAP'
                        ? onOpenOnMap({
                            napId: alert.referenceId,
                            lat: alert.latitude,
                            lng: alert.longitude,
                          })
                        : onOpenOnMap({ lat: alert.latitude, lng: alert.longitude })
                    }
                  >
                    <MapPin className="h-3.5 w-3.5 mr-1.5" />
                    Ver en mapa
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="h-8 text-xs"
                    onClick={() =>
                      onCreateTicketWithContext({
                        title: `Caída masiva ${alert.scope} ${alert.referenceName}`,
                        category: 'Averia',
                        priority: isFiberCut ? 'Critica' : 'Alta',
                        alertId: alert.id,
                        napBoxId: alert.scope === 'NAP' ? alert.referenceId : null,
                        referenceLabel: `${alert.scope} ${alert.referenceName}`,
                        latitude: alert.latitude,
                        longitude: alert.longitude,
                      })
                    }
                  >
                    <Ticket className="h-3.5 w-3.5 mr-1.5" />
                    Crear ticket
                  </Button>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
