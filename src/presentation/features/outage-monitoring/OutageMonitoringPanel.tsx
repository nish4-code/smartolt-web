import { AlertTriangle, Cable, CheckCircle2, MapPin, Send, Ticket, ZapOff } from 'lucide-react'
import {
  normalizeOutageCause,
  type MassOutageAlert,
} from '@/core/domain/outside-plant/models'
import { Badge } from '@/presentation/design-system/components/badge'
import { Button } from '@/presentation/design-system/components/button'
import { PanelHeader } from '@/presentation/design-system/components/panel-header'
import { ScrollArea } from '@/presentation/design-system/components/scroll-area'
import { cn } from '@/presentation/design-system/cn'

interface OutageMonitoringPanelProps {
  alerts: MassOutageAlert[]
  onLocateAlert: (alert: MassOutageAlert) => void
  onCreateTicketFromAlert: (alert: MassOutageAlert) => void
  onClose: () => void
}

export function OutageMonitoringPanel({
  alerts,
  onLocateAlert,
  onCreateTicketFromAlert,
  onClose,
}: OutageMonitoringPanelProps) {
  return (
    <aside className="flex h-full w-full flex-col bg-card">
      <PanelHeader
        icon={AlertTriangle}
        title="Monitor de caídas masivas"
        subtitle="Diferenciación automática de corte de fibra frente a energía"
        badge={
          alerts.length > 0 ? (
            <Badge variant="crimson">{alerts.length} activas</Badge>
          ) : (
            <Badge variant="emerald">Estable</Badge>
          )
        }
        onClose={onClose}
      />

      <ScrollArea className="flex-1 px-5 py-4">
        {alerts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-emerald-500/40 bg-emerald-500/6 p-6 text-center">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <p className="font-display mt-3 text-sm font-semibold text-foreground">
              Red estable sin caídas masivas
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Todas las cajas NAP y puertos PON supervisados operan dentro de parámetros normales.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {alerts.map((alert) => {
              const cause = normalizeOutageCause(alert.cause)
              const isFiberCut = cause === 'FiberCutLos'
              const isPowerOutage = cause === 'PowerOutage'
              const impactPercent =
                alert.totalOnus > 0
                  ? Math.min(100, Math.round((alert.affectedOnus / alert.totalOnus) * 100))
                  : 100

              return (
                <div
                  key={alert.id}
                  className={cn(
                    'rounded-xl border p-4',
                    isFiberCut
                      ? 'border-rose-500/45 bg-rose-500/8'
                      : 'border-amber-500/45 bg-amber-500/8',
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <Badge variant="secondary" className="font-mono text-[10px]">
                          {alert.scope}
                        </Badge>
                        <p className="font-display truncate text-sm font-bold text-foreground">
                          {alert.referenceName}
                        </p>
                      </div>
                      <p className="mt-1 font-mono text-xs text-muted-foreground">
                        {alert.affectedOnus} de {alert.totalOnus} ONUs afectadas ({impactPercent}%)
                      </p>
                    </div>
                    <Badge variant={isFiberCut ? 'crimson' : 'amber'}>
                      {isFiberCut ? (
                        <Cable className="h-3 w-3" />
                      ) : isPowerOutage ? (
                        <ZapOff className="h-3 w-3" />
                      ) : (
                        <AlertTriangle className="h-3 w-3" />
                      )}
                      {isFiberCut
                        ? 'Corte LOS'
                        : isPowerOutage
                          ? 'Energía'
                          : 'Offline'}
                    </Badge>
                  </div>

                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                    <div
                      className={cn(
                        'h-full rounded-full',
                        isFiberCut ? 'bg-rose-500' : 'bg-amber-500',
                      )}
                      style={{ width: `${impactPercent}%` }}
                    />
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-foreground/90">
                    {isFiberCut
                      ? 'Despachar cuadrilla de empalme con fusionadora y OTDR.'
                      : 'Posible apagón eléctrico en el sector. Confirmar suministro antes de despachar cuadrilla.'}
                  </p>

                  <div className="mt-3 flex items-center justify-between border-t border-border/50 pt-2.5">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                      <Send className="h-3 w-3 text-primary" />
                      {alert.telegramNotified ? 'Notificado en Telegram' : 'Pendiente de envío'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onCreateTicketFromAlert(alert)}
                      >
                        <Ticket className="h-3.5 w-3.5 text-primary" />
                        Crear ticket
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onLocateAlert(alert)}
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        Mapa
                      </Button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </ScrollArea>
    </aside>
  )
}
