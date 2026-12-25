import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Layers,
  MapPin,
  RefreshCw,
  Ticket,
  ZapOff,
} from 'lucide-react'
import {
  formatOpticalPowerDbm,
  type OnuGeoJsonProperties,
  type OnuSignalHistory,
  type OnuSignalPoint,
} from '@/core/domain/outside-plant/models'
import { Badge } from '@/presentation/design-system/components/badge'
import { Button } from '@/presentation/design-system/components/button'
import { PanelHeader } from '@/presentation/design-system/components/panel-header'
import { ScrollArea } from '@/presentation/design-system/components/scroll-area'
import { cn } from '@/presentation/design-system/cn'

interface OnuDetailPanelProps {
  onu: OnuGeoJsonProperties
  history: OnuSignalHistory | null
  isLoadingHistory: boolean
  isRefreshing: boolean
  onRefreshSignal: (externalId: string) => void
  onOpenNap: (napId: string) => void
  onCreateTicket: () => void
  onClose: () => void
}

function SignalStatusBadge({ onu }: { onu: OnuGeoJsonProperties }) {
  if (onu.mapState === 'Los') {
    return (
      <Badge variant="crimson">
        <AlertTriangle className="h-3 w-3" />
        LOS
      </Badge>
    )
  }

  if (onu.mapState === 'PowerFail') {
    return (
      <Badge variant="amber">
        <ZapOff className="h-3 w-3" />
        Energía
      </Badge>
    )
  }

  if (onu.mapState === 'Degraded') {
    return (
      <Badge variant="amber">
        <Activity className="h-3 w-3" />
        Degradada
      </Badge>
    )
  }

  if (onu.mapState === 'Offline') {
    return <Badge variant="secondary">Offline</Badge>
  }

  return (
    <Badge variant="emerald">
      <CheckCircle2 className="h-3 w-3" />
      Online
    </Badge>
  )
}

function SignalTrendChart({ points }: { points: OnuSignalPoint[] }) {
  const valid = points.filter((p) => p.signal1310Dbm !== null || p.signal1490Dbm !== null)
  if (valid.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-muted/30 p-4 text-center text-xs text-muted-foreground">
        Sin muestras históricas registradas en los últimos 7 días.
      </div>
    )
  }

  const width = 330
  const height = 128
  const padX = 28
  const padY = 14
  const minDbm = -31
  const maxDbm = -14

  const yForDbm = (dbm: number) => {
    const clamped = Math.max(minDbm, Math.min(maxDbm, dbm))
    const ratio = (clamped - minDbm) / (maxDbm - minDbm)
    return height - padY - ratio * (height - padY * 2)
  }

  const xForIndex = (index: number) => {
    if (valid.length === 1) {
      return width / 2
    }
    return padX + (index / (valid.length - 1)) * (width - padX * 2)
  }

  const line1310 = valid
    .map((p, idx) =>
      p.signal1310Dbm !== null ? `${xForIndex(idx).toFixed(1)},${yForDbm(p.signal1310Dbm).toFixed(1)}` : null,
    )
    .filter(Boolean)
    .join(' ')

  const line1490 = valid
    .map((p, idx) =>
      p.signal1490Dbm !== null ? `${xForIndex(idx).toFixed(1)},${yForDbm(p.signal1490Dbm).toFixed(1)}` : null,
    )
    .filter(Boolean)
    .join(' ')

  const yOptimal = yForDbm(-24)
  const yCritical = yForDbm(-27.5)

  return (
    <div className="rounded-xl border border-border bg-muted/30 p-3">
      <div className="mb-2 flex items-center justify-between text-[11px]">
        <span className="font-semibold text-foreground">Evolución óptica (7 días)</span>
        <div className="flex items-center gap-3 font-mono text-[10px] text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <span className="h-1.5 w-3 rounded-full bg-cyan-500" />
            1310 nm
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-1.5 w-3 rounded-full bg-emerald-500" />
            1490 nm
          </span>
        </div>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="h-32 w-full">
        <line
          x1={padX}
          x2={width - 8}
          y1={yOptimal}
          y2={yOptimal}
          stroke="#f59e0b"
          strokeOpacity="0.45"
          strokeDasharray="3 3"
          strokeWidth="1"
        />
        <text x="2" y={yOptimal + 3} fill="#94a3b8" fontSize="8" fontFamily="JetBrains Mono, monospace">
          -24
        </text>

        <line
          x1={padX}
          x2={width - 8}
          y1={yCritical}
          y2={yCritical}
          stroke="#f43f5e"
          strokeOpacity="0.5"
          strokeDasharray="3 3"
          strokeWidth="1"
        />
        <text x="2" y={yCritical + 3} fill="#94a3b8" fontSize="8" fontFamily="JetBrains Mono, monospace">
          -27.5
        </text>

        {line1490 && (
          <polyline
            fill="none"
            stroke="#10b981"
            strokeWidth="1.8"
            strokeDasharray="4 3"
            points={line1490}
          />
        )}

        {line1310 && (
          <polyline
            fill="none"
            stroke="#06b6d4"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={line1310}
          />
        )}

        {valid.map((p, idx) =>
          p.signal1310Dbm !== null ? (
            <circle
              key={`${p.recordedUtc}-${idx}`}
              cx={xForIndex(idx)}
              cy={yForDbm(p.signal1310Dbm)}
              r="3"
              fill="#06b6d4"
            />
          ) : null,
        )}
      </svg>

      <div className="mt-1 flex items-center justify-between font-mono text-[10px] text-muted-foreground">
        <span>{new Date(valid[0].recordedUtc).toLocaleDateString('es-PE', { day: '2-digit', month: 'short' })}</span>
        <span>{valid.length} muestras</span>
        <span>
          {new Date(valid[valid.length - 1].recordedUtc).toLocaleDateString('es-PE', {
            day: '2-digit',
            month: 'short',
          })}
        </span>
      </div>
    </div>
  )
}

export function OnuDetailPanel({
  onu,
  history,
  isLoadingHistory,
  isRefreshing,
  onRefreshSignal,
  onOpenNap,
  onCreateTicket,
  onClose,
}: OnuDetailPanelProps) {
  return (
    <aside className="flex h-full w-full flex-col bg-card">
      <PanelHeader
        icon={Cpu}
        title={onu.name}
        subtitle={onu.address || 'Sin dirección registrada'}
        badge={<SignalStatusBadge onu={onu} />}
        onClose={onClose}
      />

      <ScrollArea className="flex-1 px-5 py-4">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-border bg-muted/35 p-3">
              <p className="text-[10px] font-medium text-muted-foreground">Potencia Rx (1310 nm)</p>
              <p
                className={cn(
                  'mt-1 font-mono text-sm font-bold',
                  onu.signalQuality === 'Critical'
                    ? 'text-rose-600 dark:text-rose-400'
                    : onu.signalQuality === 'Attenuated'
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-emerald-700 dark:text-emerald-400',
                )}
              >
                {formatOpticalPowerDbm(onu.signal1310)}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-muted/35 p-3">
              <p className="text-[10px] font-medium text-muted-foreground">Potencia Tx/Rx (1490 nm)</p>
              <p className="mt-1 font-mono text-sm font-bold text-foreground">
                {formatOpticalPowerDbm(onu.signal1490)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button
              size="default"
              disabled={isRefreshing}
              onClick={() => onRefreshSignal(onu.externalId)}
            >
              <RefreshCw className={cn('h-3.5 w-3.5', isRefreshing && 'animate-spin')} />
              {isRefreshing ? 'Midiendo...' : 'Medir señal'}
            </Button>
            <Button size="default" variant="outline" onClick={onCreateTicket}>
              <Ticket className="h-3.5 w-3.5 text-primary" />
              Crear ticket
            </Button>
          </div>

          <div className="space-y-2 rounded-xl border border-border bg-muted/25 p-3.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Serie ONU</span>
              <span className="font-mono font-semibold text-foreground">{onu.serialNumber}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">OLT</span>
              <span className="font-medium text-foreground">{onu.oltName}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Puerto PON</span>
              <span className="font-mono text-foreground">
                {onu.board}/{onu.port}:{onu.onuIndex}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Caja NAP</span>
              <span className="font-medium text-foreground">
                {onu.napName ?? 'Sin asignar'}
                {onu.odbPort ? ` · Puerto ${onu.odbPort}` : ''}
              </span>
            </div>
            {onu.sealNumber && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Precinto</span>
                <span className="font-mono text-foreground">{onu.sealNumber}</span>
              </div>
            )}
          </div>

          {onu.napBoxId && (
            <Button
              variant="outline"
              className="w-full"
              onClick={() => onOpenNap(onu.napBoxId!)}
            >
              <Layers className="h-4 w-4 text-primary" />
              Abrir diagrama de caja {onu.napName ?? 'NAP'}
            </Button>
          )}

          {isLoadingHistory ? (
            <div className="rounded-xl border border-border bg-muted/25 p-4 text-center text-xs text-muted-foreground">
              Cargando historial óptico...
            </div>
          ) : (
            <SignalTrendChart points={history?.points ?? []} />
          )}

          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 text-primary" />
            <span>
              Último cambio:{' '}
              {new Date(onu.lastStatusChangeUtc).toLocaleString('es-PE', {
                day: '2-digit',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          </div>
        </div>
      </ScrollArea>
    </aside>
  )
}
