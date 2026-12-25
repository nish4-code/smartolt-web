import * as React from 'react'
import {
  CheckCircle2,
  ChevronRight,
  Compass,
  Link2,
  MapPinOff,
  Navigation,
  Ruler,
  XCircle,
} from 'lucide-react'
import type { CoverageQueryLog, FeasibilityResult } from '@/core/domain/outside-plant/models'
import { Badge } from '@/presentation/design-system/components/badge'
import { Button } from '@/presentation/design-system/components/button'
import { Input } from '@/presentation/design-system/components/input'
import { PanelHeader } from '@/presentation/design-system/components/panel-header'
import { ScrollArea } from '@/presentation/design-system/components/scroll-area'
import { Separator } from '@/presentation/design-system/components/separator'
import { cn } from '@/presentation/design-system/cn'

interface FeasibilityPanelProps {
  latitude: string
  longitude: string
  radiusMeters: number
  result: FeasibilityResult | null
  uncoveredDemand: CoverageQueryLog[]
  realDropDistanceMeters: number | null
  isRealStreetRoute: boolean
  isLoading: boolean
  onChangeLatitude: (value: string) => void
  onChangeLongitude: (value: string) => void
  onChangeRadius: (radius: number) => void
  onCheck: () => void
  onCheckCoordinates: (lat: number, lng: number) => void
  onSelectNapId: (napId: string) => void
  onClose: () => void
}

function parseSmartCoordinateInput(raw: string): { lat: number; lng: number } | null {
  const trimmed = raw.trim()
  if (!trimmed) {
    return null
  }

  const patterns = [
    /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/,
    /[?&](?:q|ll|destination)=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/,
    /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/,
    /^\s*(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)\s*$/,
  ]

  for (const regex of patterns) {
    const match = trimmed.match(regex)
    if (match) {
      const lat = Number(match[1])
      const lng = Number(match[2])
      if (
        !Number.isNaN(lat) &&
        !Number.isNaN(lng) &&
        lat >= -90 &&
        lat <= 90 &&
        lng >= -180 &&
        lng <= 180
      ) {
        return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) }
      }
    }
  }

  return null
}

export function FeasibilityPanel({
  latitude,
  longitude,
  radiusMeters,
  result,
  uncoveredDemand,
  realDropDistanceMeters,
  isRealStreetRoute,
  isLoading,
  onChangeLatitude,
  onChangeLongitude,
  onChangeRadius,
  onCheck,
  onCheckCoordinates,
  onSelectNapId,
  onClose,
}: FeasibilityPanelProps) {
  const [smartInput, setSmartInput] = React.useState('')
  const [parseError, setParseError] = React.useState<string | null>(null)

  const handleSmartInputApply = () => {
    const parsed = parseSmartCoordinateInput(smartInput)
    if (!parsed) {
      setParseError('Pega "lat, lng" o un enlace de Google Maps con coordenadas.')
      return
    }
    setParseError(null)
    onChangeLatitude(String(parsed.lat))
    onChangeLongitude(String(parsed.lng))
    onCheckCoordinates(parsed.lat, parsed.lng)
  }

  return (
    <aside className="flex h-full w-full flex-col bg-card">
      <PanelHeader
        icon={Compass}
        title="Verificador de factibilidad"
        subtitle="Pega coordenadas, enlace de Google Maps o haz clic en el mapa"
        onClose={onClose}
      />

      <div className="space-y-3 border-b border-border bg-muted/25 px-5 py-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-muted-foreground">
            Búsqueda rápida (coordenadas o Google Maps)
          </label>
          <div className="flex items-center gap-1.5">
            <div className="relative flex-1">
              <Link2 className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={smartInput}
                onChange={(e) => {
                  const next = e.target.value
                  setSmartInput(next)
                  setParseError(null)
                  const parsed = parseSmartCoordinateInput(next)
                  if (parsed) {
                    onChangeLatitude(String(parsed.lat))
                    onChangeLongitude(String(parsed.lng))
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleSmartInputApply()
                  }
                }}
                placeholder="-12.1225, -77.0289 o URL de Maps"
                className="pl-8 font-mono text-xs"
              />
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 px-3"
              disabled={!smartInput.trim() || isLoading}
              onClick={handleSmartInputApply}
            >
              Ir
            </Button>
          </div>
          {parseError && <p className="text-[11px] text-rose-600 dark:text-rose-400">{parseError}</p>}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-muted-foreground">Latitud</label>
            <Input
              value={latitude}
              onChange={(e) => onChangeLatitude(e.target.value)}
              placeholder="-12.1225"
              className="font-mono text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-muted-foreground">Longitud</label>
            <Input
              value={longitude}
              onChange={(e) => onChangeLongitude(e.target.value)}
              placeholder="-77.0289"
              className="font-mono text-xs"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">Radio de búsqueda</span>
          <div className="inline-flex rounded-lg border border-border bg-secondary/70 p-0.5">
            {[150, 200, 300, 450].map((radius) => (
              <button
                key={radius}
                type="button"
                onClick={() => onChangeRadius(radius)}
                className={cn(
                  'cursor-pointer rounded-md px-2 py-1 font-mono text-[11px] font-semibold transition-all',
                  radiusMeters === radius
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {radius}m
              </button>
            ))}
          </div>
        </div>

        <Button className="w-full" size="lg" onClick={onCheck} disabled={isLoading}>
          <Compass className="h-4 w-4" />
          {isLoading ? 'Evaluando cobertura...' : 'Evaluar cobertura'}
        </Button>
      </div>

      <ScrollArea className="flex-1 px-5 py-4">
        <div className="space-y-5">
          {!result ? (
            <div className="rounded-xl border border-dashed border-border bg-muted/35 p-6 text-center">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Navigation className="h-5 w-5" />
              </div>
              <p className="font-display mt-3 text-sm font-semibold text-foreground">
                Marca un domicilio en el mapa
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Detectamos automáticamente las cajas NAP dentro del radio, puertos disponibles y
                tendido de cable drop por calle.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div
                className={cn(
                  'rounded-xl border p-4',
                  result.hasCoverage
                    ? 'border-emerald-500/40 bg-emerald-500/10'
                    : 'border-rose-500/40 bg-rose-500/10',
                )}
              >
                <div className="flex items-center gap-2.5">
                  {result.hasCoverage ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <XCircle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
                  )}
                  <div>
                    <p className="font-display text-sm font-bold text-foreground">
                      {result.hasCoverage
                        ? 'Instalación factible'
                        : 'Sin puertos disponibles en el radio'}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {result.hasCoverage
                        ? 'Cobertura confirmada con puerto libre inmediato'
                        : 'Consulta registrada en demanda sin cobertura'}
                    </p>
                  </div>
                </div>

                {result.recommendedNap && (
                  <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-border/50 pt-3">
                    <div className="rounded-lg bg-card/80 p-2.5">
                      <p className="text-[10px] font-medium text-muted-foreground">
                        NAP recomendada
                      </p>
                      <p className="font-display mt-0.5 truncate text-xs font-bold text-foreground">
                        {result.recommendedNap.name}
                      </p>
                    </div>
                    <div className="rounded-lg bg-card/80 p-2.5">
                      <p className="text-[10px] font-medium text-muted-foreground">
                        {isRealStreetRoute ? 'Drop por calle' : 'Drop estimado'}
                      </p>
                      <p className="mt-0.5 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
                        {realDropDistanceMeters ??
                          result.recommendedNap.estimatedDropCableMeters}{' '}
                        m
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-foreground">
                    Cajas dentro de {result.radiusMeters} m
                  </p>
                  <Badge variant="secondary">{result.nearbyNaps.length}</Badge>
                </div>
                {result.nearbyNaps.map((nap) => (
                  <button
                    key={nap.napId}
                    type="button"
                    onClick={() => onSelectNapId(nap.napId)}
                    className="group flex w-full cursor-pointer items-center justify-between rounded-xl border border-border bg-muted/30 p-3 text-left transition-all hover:border-primary/45 hover:bg-secondary/60"
                  >
                    <div className="min-w-0">
                      <p className="font-display truncate text-xs font-bold text-foreground">
                        {nap.name}
                      </p>
                      <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
                        <Ruler className="h-3 w-3 text-primary" />
                        {nap.linearDistanceMeters}m lineal · {nap.estimatedDropCableMeters}m drop
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Badge variant={nap.isFeasible ? 'emerald' : 'crimson'}>
                        {nap.freePorts}/{nap.portCapacity}
                      </Badge>
                      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {uncoveredDemand.length > 0 && (
            <div className="space-y-2.5">
              <Separator />
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <MapPinOff className="h-3.5 w-3.5 text-rose-500" />
                  Demanda sin cobertura reciente
                </span>
                <Badge variant="crimson">{uncoveredDemand.length}</Badge>
              </div>
              <div className="space-y-1.5">
                {uncoveredDemand.slice(0, 8).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onChangeLatitude(String(item.latitude))
                      onChangeLongitude(String(item.longitude))
                      onCheckCoordinates(item.latitude, item.longitude)
                    }}
                    className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-border bg-muted/25 px-3 py-2 text-left text-xs transition-colors hover:border-primary/40 hover:bg-secondary/60"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] font-semibold text-foreground">
                        {item.latitude.toFixed(5)}, {item.longitude.toFixed(5)}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        Radio {item.radiusMeters} m
                        {item.nearestDistanceMeters !== null
                          ? ` · NAP más cercana a ${item.nearestDistanceMeters} m`
                          : ''}
                      </p>
                    </div>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </ScrollArea>
    </aside>
  )
}
