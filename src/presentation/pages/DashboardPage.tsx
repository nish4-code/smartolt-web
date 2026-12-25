import * as React from 'react'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Box,
  CheckCircle2,
  ClipboardList,
  Compass,
  Cpu,
  Map as MapIcon,
  MapPin,
  Radio,
  Route,
  Settings,
  Ticket,
  UserCog,
  Users,
  WifiOff,
} from 'lucide-react'
import {
  normalizeOutageCause,
  type MassOutageAlert,
  type OnuGeoJsonCollection,
  type OutsidePlantMap,
  type SupportTicket,
} from '@/core/domain/outside-plant/models'
import { Badge } from '@/presentation/design-system/components/badge'
import { Button } from '@/presentation/design-system/components/button'
import type { TicketDraftContext } from '@/presentation/features/tickets/TicketsPanel'
import type { AppRoutePath, MapDeepLinkTarget } from '@/presentation/navigation/useAppRouter'

interface DashboardPageProps {
  mapData: OutsidePlantMap | null
  onusGeoJson: OnuGeoJsonCollection | null
  tickets: SupportTicket[]
  onNavigate: (path: AppRoutePath) => void
  onOpenOnMap: (target: MapDeepLinkTarget) => void
  onCreateTicketWithContext: (draft: TicketDraftContext) => void
}

interface ZoneOccupancyItem {
  zoneName: string
  napCount: number
  occupiedPorts: number
  totalPorts: number
  percentage: number
  representativeNapId: string
  representativeLat: number | null
  representativeLng: number | null
}

export function DashboardPage({
  mapData,
  onusGeoJson,
  tickets,
  onNavigate,
  onOpenOnMap,
  onCreateTicketWithContext,
}: DashboardPageProps) {
  const onuStats = React.useMemo(() => {
    const features = onusGeoJson?.features ?? []
    let online = 0
    let degraded = 0
    let los = 0
    let powerFail = 0
    let offline = 0

    for (const f of features) {
      switch (f.properties.mapState) {
        case 'Online':
          online++
          break
        case 'Degraded':
          degraded++
          break
        case 'Los':
          los++
          break
        case 'PowerFail':
          powerFail++
          break
        default:
          offline++
          break
      }
    }

    const total = features.length
    const operative = online + degraded
    const availabilityPct = total > 0 ? Math.round((operative / total) * 100) : 100

    return { online, degraded, los, powerFail, offline, total, operative, availabilityPct }
  }, [onusGeoJson])

  const ticketStats = React.useMemo(() => {
    let open = 0
    let inProgress = 0
    let resolved = 0
    for (const t of tickets) {
      if (t.status === 'Resuelto') {
        resolved++
      } else if (t.status === 'EnProceso') {
        inProgress++
      } else {
        open++
      }
    }
    return { open, inProgress, resolved, total: tickets.length, active: open + inProgress }
  }, [tickets])

  const portStats = React.useMemo(() => {
    const naps = mapData?.napBoxes ?? []
    const totalPorts = naps.reduce((acc, n) => acc + n.portCapacity, 0)
    const occupiedPorts = naps.reduce((acc, n) => acc + n.occupiedPorts, 0)
    const freePorts = Math.max(0, totalPorts - occupiedPorts)
    const occupancyPct = totalPorts > 0 ? Math.round((occupiedPorts / totalPorts) * 100) : 0
    const saturatedCount = naps.filter(
      (n) => n.freePorts === 0 || n.operationalState === 'Full',
    ).length
    return { totalPorts, occupiedPorts, freePorts, occupancyPct, saturatedCount }
  }, [mapData?.napBoxes])

  const zoneOccupancy = React.useMemo<ZoneOccupancyItem[]>(() => {
    const naps = mapData?.napBoxes ?? []
    const byZone = new Map<string, ZoneOccupancyItem>()

    for (const nap of naps) {
      const zone = nap.zoneName?.trim() || 'Sin zona'
      const current = byZone.get(zone)
      if (!current) {
        byZone.set(zone, {
          zoneName: zone,
          napCount: 1,
          occupiedPorts: nap.occupiedPorts,
          totalPorts: nap.portCapacity,
          percentage: 0,
          representativeNapId: nap.id,
          representativeLat: nap.latitude,
          representativeLng: nap.longitude,
        })
      } else {
        current.napCount += 1
        current.occupiedPorts += nap.occupiedPorts
        current.totalPorts += nap.portCapacity
      }
    }

    return Array.from(byZone.values())
      .map((item) => ({
        ...item,
        percentage:
          item.totalPorts > 0 ? Math.round((item.occupiedPorts / item.totalPorts) * 100) : 0,
      }))
      .sort((a, b) => b.percentage - a.percentage)
      .slice(0, 6)
  }, [mapData?.napBoxes])

  const topSaturatedNaps = React.useMemo(() => {
    return (mapData?.napBoxes ?? [])
      .map((nap) => ({
        nap,
        pct:
          nap.portCapacity > 0
            ? Math.round((nap.occupiedPorts / nap.portCapacity) * 100)
            : 0,
      }))
      .sort((a, b) => b.pct - a.pct)
      .slice(0, 5)
  }, [mapData?.napBoxes])

  const routeStats = React.useMemo(() => {
    const routes = mapData?.fiberRoutes ?? []
    const troncales = routes.filter((r) => r.routeType === 'Troncal').length
    const distribucion = routes.length - troncales
    return { total: routes.length, troncales, distribucion }
  }, [mapData?.fiberRoutes])

  const activeAlerts = mapData?.activeAlerts ?? []

  const donutSegments = React.useMemo(() => {
    const radius = 56
    const circumference = 2 * Math.PI * radius
    const total = Math.max(1, onuStats.total)
    const raw = [
      { key: 'Online', label: 'Online', value: onuStats.online, color: '#10b981' },
      { key: 'Degraded', label: 'Degradada', value: onuStats.degraded, color: '#f97316' },
      { key: 'Los', label: 'LOS / Corte', value: onuStats.los, color: '#f43f5e' },
      {
        key: 'PowerFail',
        label: 'Power / Offline',
        value: onuStats.powerFail + onuStats.offline,
        color: '#64748b',
      },
    ]

    let accumulated = 0
    return raw.map((seg) => {
      const length = (seg.value / total) * circumference
      const offset = -accumulated
      accumulated += length
      return { ...seg, radius, circumference, length, offset }
    })
  }, [onuStats])

  const handleOpenAlertOnMap = (alert: MassOutageAlert) => {
    if (alert.scope === 'NAP') {
      onOpenOnMap({ napId: alert.referenceId, lat: alert.latitude, lng: alert.longitude })
      return
    }
    onOpenOnMap({ lat: alert.latitude, lng: alert.longitude })
  }

  return (
    <div className="w-full p-4 md:p-5 space-y-5">
      <section className="relative overflow-hidden rounded-3xl border border-orange-500/25 bg-gradient-to-br from-orange-500/15 via-card to-card p-5 md:p-6 shadow-sm">
        <div className="pointer-events-none absolute -right-14 -top-14 h-52 w-52 rounded-full bg-orange-500/15 blur-3xl" />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-3 py-1 text-[11px] font-semibold text-orange-700 dark:text-orange-300">
              <Radio className="h-3.5 w-3.5" />
              Centro de Control FTTH en Tiempo Real
            </div>
            <h2 className="font-display text-xl md:text-2xl font-bold tracking-tight text-foreground">
              Salud operativa al {onuStats.availabilityPct}% · {onuStats.operative} de{' '}
              {onuStats.total} ONUs con enlace
            </h2>
            <p className="text-xs md:text-sm text-muted-foreground">
              Monitorea la planta externa, identifica cuellos de botella por zona y salta
              directo al mapa o a los tickets sin perder contexto.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              size="sm"
              className="h-9 rounded-xl px-4 text-xs font-semibold shadow-sm"
              onClick={() => onNavigate('/mapa')}
            >
              <MapIcon className="h-4 w-4 mr-1.5" />
              Abrir Mapa FTTH
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-9 rounded-xl px-3.5 text-xs bg-card/80"
              onClick={() => onNavigate('/cobertura')}
            >
              <Compass className="h-4 w-4 mr-1.5 text-primary" />
              Consultar cobertura
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-9 rounded-xl px-3.5 text-xs bg-card/80"
              onClick={() => onNavigate('/tickets')}
            >
              <ClipboardList className="h-4 w-4 mr-1.5 text-primary" />
              Tickets ({ticketStats.active})
            </Button>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => onNavigate('/clientes')}
          className="group rounded-2xl border border-border bg-card p-4 text-left transition-all hover:border-primary/60 hover:shadow-md cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">ONUs Online</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between">
            <span className="font-display text-3xl font-bold text-foreground">
              {onuStats.online}
            </span>
            <span className="inline-flex items-center text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              {onuStats.total > 0 ? Math.round((onuStats.online / onuStats.total) * 100) : 0}%
              <ArrowUpRight className="h-3.5 w-3.5 ml-0.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{
                width: `${onuStats.total > 0 ? (onuStats.online / onuStats.total) * 100 : 0}%`,
              }}
            />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('/clientes')}
          className="group rounded-2xl border border-border bg-card p-4 text-left transition-all hover:border-primary/60 hover:shadow-md cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Señal Degradada</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-500/15 text-orange-600 dark:text-orange-400">
              <Activity className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between">
            <span className="font-display text-3xl font-bold text-orange-600 dark:text-orange-400">
              {onuStats.degraded}
            </span>
            <span className="inline-flex items-center text-[11px] font-medium text-muted-foreground group-hover:text-primary">
              Revisar potencia
              <ArrowUpRight className="h-3.5 w-3.5 ml-0.5" />
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-orange-500 transition-all"
              style={{
                width: `${onuStats.total > 0 ? (onuStats.degraded / onuStats.total) * 100 : 0}%`,
              }}
            />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('/alertas')}
          className="group rounded-2xl border border-border bg-card p-4 text-left transition-all hover:border-rose-500/60 hover:shadow-md cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">
              Cortes / Caídas Activas
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-500/12 text-rose-600 dark:text-rose-400">
              <WifiOff className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between">
            <span className="font-display text-3xl font-bold text-rose-600 dark:text-rose-400">
              {onuStats.los + onuStats.powerFail}
            </span>
            <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
              {activeAlerts.length} alertas
            </span>
          </div>
          <p className="mt-2.5 text-[11px] text-muted-foreground">
            {onuStats.los} LOS fibra · {onuStats.powerFail} Power Fail
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('/mapa')}
          className="group rounded-2xl border border-border bg-card p-4 text-left transition-all hover:border-primary/60 hover:shadow-md cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">
              Ocupación Planta NAP
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-500/15 text-primary">
              <Box className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between">
            <span className="font-display text-3xl font-bold text-foreground">
              {portStats.occupancyPct}%
            </span>
            <span className="text-[11px] text-muted-foreground">
              {portStats.freePorts} libres
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-500 transition-all"
              style={{ width: `${portStats.occupancyPct}%` }}
            />
          </div>
        </button>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 rounded-2xl border border-border bg-card p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-bold text-foreground">Distribución de Salud ONU</h3>
              <p className="text-[11px] text-muted-foreground">
                Estado óptico actual de toda la red
              </p>
            </div>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 px-2 text-[11px] text-primary"
              onClick={() => onNavigate('/clientes')}
            >
              Directorio
              <ArrowRight className="h-3 w-3 ml-1" />
            </Button>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-5 my-2">
            <div className="relative h-36 w-36 shrink-0">
              <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
                <circle
                  cx="70"
                  cy="70"
                  r="56"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="14"
                  className="text-muted/70"
                />
                {donutSegments.map((seg) =>
                  seg.value > 0 ? (
                    <circle
                      key={seg.key}
                      cx="70"
                      cy="70"
                      r={seg.radius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="14"
                      strokeDasharray={`${seg.length} ${seg.circumference}`}
                      strokeDashoffset={seg.offset}
                      strokeLinecap="butt"
                    />
                  ) : null,
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-display text-2xl font-bold text-foreground">
                  {onuStats.availabilityPct}%
                </span>
                <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  Operativo
                </span>
              </div>
            </div>

            <div className="flex-1 w-full space-y-2">
              {donutSegments.map((seg) => (
                <button
                  key={seg.key}
                  type="button"
                  onClick={() => onNavigate('/clientes')}
                  className="flex w-full items-center justify-between rounded-lg px-2 py-1 text-xs hover:bg-muted/60 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: seg.color }}
                    />
                    {seg.label}
                  </span>
                  <span className="font-semibold text-foreground">{seg.value}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-foreground">Ocupación de Puertos por Zona</h3>
              <p className="text-[11px] text-muted-foreground">
                Haz clic en una zona para ubicarla en el mapa
              </p>
            </div>
            <Badge variant="default" className="text-[10px]">
              {portStats.occupiedPorts}/{portStats.totalPorts} puertos
            </Badge>
          </div>

          <div className="space-y-3 flex-1">
            {zoneOccupancy.length === 0 ? (
              <p className="py-8 text-center text-xs text-muted-foreground">
                Sin zonas registradas todavía.
              </p>
            ) : (
              zoneOccupancy.map((zone) => {
                const isHigh = zone.percentage >= 85
                const isMedium = zone.percentage >= 65 && zone.percentage < 85
                return (
                  <button
                    key={zone.zoneName}
                    type="button"
                    onClick={() =>
                      onOpenOnMap({
                        napId: zone.representativeNapId,
                        lat: zone.representativeLat,
                        lng: zone.representativeLng,
                      })
                    }
                    className="group block w-full text-left space-y-1.5 rounded-xl p-1.5 -mx-1.5 hover:bg-muted/50 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-foreground group-hover:text-primary transition-colors">
                        {zone.zoneName}
                        <span className="ml-1.5 text-[10px] font-normal text-muted-foreground">
                          ({zone.napCount} NAPs)
                        </span>
                      </span>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {zone.occupiedPorts}/{zone.totalPorts} ·{' '}
                        <strong className="text-foreground">{zone.percentage}%</strong>
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isHigh
                            ? 'bg-gradient-to-r from-rose-500 to-orange-500'
                            : isMedium
                              ? 'bg-gradient-to-r from-orange-500 to-amber-400'
                              : 'bg-gradient-to-r from-orange-500 to-orange-400'
                        }`}
                        style={{ width: `${Math.max(4, zone.percentage)}%` }}
                      />
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-3 rounded-2xl border border-border bg-card p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-foreground">Pulso de Tickets</h3>
              <Button
                size="sm"
                variant="ghost"
                className="h-7 px-2 text-[11px] text-primary"
                onClick={() => onNavigate('/tickets')}
              >
                Abrir
                <ArrowRight className="h-3 w-3 ml-1" />
              </Button>
            </div>

            <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted gap-0.5">
              {ticketStats.total > 0 ? (
                <>
                  <div
                    className="bg-rose-500 transition-all"
                    style={{ width: `${(ticketStats.open / ticketStats.total) * 100}%` }}
                  />
                  <div
                    className="bg-orange-500 transition-all"
                    style={{ width: `${(ticketStats.inProgress / ticketStats.total) * 100}%` }}
                  />
                  <div
                    className="bg-emerald-500 transition-all"
                    style={{ width: `${(ticketStats.resolved / ticketStats.total) * 100}%` }}
                  />
                </>
              ) : (
                <div className="w-full bg-emerald-500/30" />
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-muted/50 p-2">
                <p className="text-lg font-bold text-rose-600 dark:text-rose-400">
                  {ticketStats.open}
                </p>
                <p className="text-[10px] text-muted-foreground">Abiertos</p>
              </div>
              <div className="rounded-xl bg-muted/50 p-2">
                <p className="text-lg font-bold text-orange-600 dark:text-orange-400">
                  {ticketStats.inProgress}
                </p>
                <p className="text-[10px] text-muted-foreground">Proceso</p>
              </div>
              <div className="rounded-xl bg-muted/50 p-2">
                <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                  {ticketStats.resolved}
                </p>
                <p className="text-[10px] text-muted-foreground">Resueltos</p>
              </div>
            </div>
          </div>

          <div className="border-t border-border pt-3.5 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Inventario de Topología
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="flex items-center gap-2 rounded-xl border border-border/70 bg-muted/30 px-2.5 py-2">
                <Cpu className="h-3.5 w-3.5 text-primary shrink-0" />
                <div>
                  <p className="font-bold leading-none">{mapData?.olts?.length ?? 0}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">OLTs</p>
                </div>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-border/70 bg-muted/30 px-2.5 py-2">
                <Box className="h-3.5 w-3.5 text-primary shrink-0" />
                <div>
                  <p className="font-bold leading-none">{mapData?.cabinets.length ?? 0}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">Gabinetes</p>
                </div>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-border/70 bg-muted/30 px-2.5 py-2">
                <Route className="h-3.5 w-3.5 text-primary shrink-0" />
                <div>
                  <p className="font-bold leading-none">{routeStats.troncales}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">Troncales</p>
                </div>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-border/70 bg-muted/30 px-2.5 py-2">
                <Route className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                <div>
                  <p className="font-bold leading-none">{routeStats.distribucion}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">Distribución</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-2xl border border-border bg-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-primary" />
              <div>
                <h3 className="text-sm font-bold text-foreground">Alertas de Red Activas</h3>
                <p className="text-[11px] text-muted-foreground">
                  Incidencias masivas por puerto PON o caja NAP
                </p>
              </div>
            </div>
            <Button
              size="sm"
              variant="ghost"
              className="text-xs text-primary"
              onClick={() => onNavigate('/alertas')}
            >
              Ver historial
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </Button>
          </div>

          <div className="divide-y divide-border">
            {activeAlerts.length === 0 ? (
              <div className="p-8 text-center">
                <CheckCircle2 className="h-8 w-8 mx-auto text-emerald-500 mb-2" />
                <p className="text-sm font-semibold text-foreground">
                  Red operando sin caídas masivas
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Todos los puertos PON y cajas NAP reportan operación estable.
                </p>
              </div>
            ) : (
              activeAlerts.slice(0, 5).map((alert) => {
                const cause = normalizeOutageCause(alert.cause)
                const isFiberCut = cause === 'FiberCutLos'
                return (
                  <div
                    key={alert.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 hover:bg-muted/30 transition-colors"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant={isFiberCut ? 'crimson' : 'amber'}>
                          {isFiberCut ? 'Corte de fibra (LOS)' : 'Corte eléctrico'}
                        </Badge>
                        <Badge variant="outline">{alert.scope}</Badge>
                        <span className="text-xs font-bold text-foreground truncate">
                          {alert.referenceName}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {alert.affectedOnus}/{alert.totalOnus} ONUs afectadas ·{' '}
                        {new Date(alert.detectedUtc).toLocaleString('es-PE')}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs"
                        onClick={() => handleOpenAlertOnMap(alert)}
                      >
                        <MapPin className="h-3.5 w-3.5 mr-1 text-primary" />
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
                        <Ticket className="h-3.5 w-3.5 mr-1" />
                        Ticket
                      </Button>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-border bg-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <div>
              <h3 className="text-sm font-bold text-foreground">Top Cajas NAP con Mayor Carga</h3>
              <p className="text-[11px] text-muted-foreground">
                {portStats.saturatedCount} cajas sin puertos libres actualmente
              </p>
            </div>
            <Button
              size="sm"
              variant="ghost"
              className="text-xs text-primary"
              onClick={() => onNavigate('/mapa')}
            >
              Mapa
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </Button>
          </div>

          <div className="divide-y divide-border">
            {topSaturatedNaps.length === 0 ? (
              <div className="p-6 text-center text-xs text-muted-foreground">
                No hay cajas NAP registradas todavía.
              </div>
            ) : (
              topSaturatedNaps.map(({ nap, pct }) => (
                <div
                  key={nap.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-muted/30 transition-colors"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-bold text-foreground">{nap.name}</p>
                      <span className="text-[11px] font-mono font-semibold text-muted-foreground">
                        {nap.occupiedPorts}/{nap.portCapacity} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className={`h-full rounded-full ${
                          pct >= 90 ? 'bg-rose-500' : pct >= 70 ? 'bg-orange-500' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="truncate text-[10px] text-muted-foreground">{nap.zoneName}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 px-2.5 text-[11px] shrink-0"
                    onClick={() =>
                      onOpenOnMap({
                        napId: nap.id,
                        lat: nap.latitude,
                        lng: nap.longitude,
                      })
                    }
                  >
                    <MapPin className="h-3 w-3 mr-1 text-primary" />
                    Ubicar
                  </Button>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {(
          [
            {
              path: '/clientes',
              title: 'Directorio ONUs',
              desc: 'Buscar clientes y señal óptica',
              icon: Users,
            },
            {
              path: '/cobertura',
              title: 'Factibilidad Comercial',
              desc: 'Validar cobertura y demanda',
              icon: Compass,
            },
            {
              path: '/trabajadores',
              title: 'Equipo Técnico',
              desc: 'Roles y carga de tickets',
              icon: UserCog,
            },
            {
              path: '/configuracion',
              title: 'SmartOLT y Alertas',
              desc: 'API Key, Telegram y Webhook',
              icon: Settings,
            },
          ] as const
        ).map((shortcut) => {
          const Icon = shortcut.icon
          return (
            <button
              key={shortcut.path}
              type="button"
              onClick={() => onNavigate(shortcut.path)}
              className="group flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5 text-left transition-all hover:border-primary/60 hover:bg-accent/30 cursor-pointer"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-foreground">{shortcut.title}</p>
                <p className="truncate text-[11px] text-muted-foreground">{shortcut.desc}</p>
              </div>
            </button>
          )
        })}
      </section>
    </div>
  )
}
