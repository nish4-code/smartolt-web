import * as React from 'react'
import {
  CheckCircle2,
  Compass,
  MapPin,
  Search,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import type { FtthUseCases } from '@/core/application/outside-plant/ftthUseCases'
import type {
  CoverageQueryLog,
  FeasibilityResult,
} from '@/core/domain/outside-plant/models'
import { Badge } from '@/presentation/design-system/components/badge'
import { Button } from '@/presentation/design-system/components/button'
import { Input } from '@/presentation/design-system/components/input'
import type { MapDeepLinkTarget } from '@/presentation/navigation/useAppRouter'

interface CoveragePageProps {
  useCases: FtthUseCases
  uncoveredDemand: CoverageQueryLog[]
  onRefreshUncoveredDemand: (updated: CoverageQueryLog[]) => void
  onOpenOnMap: (target: MapDeepLinkTarget) => void
}

function parseCoordinateInput(raw: string): { lat: number; lng: number } | null {
  const cleaned = raw.trim()
  if (!cleaned) {
    return null
  }
  const urlMatch = cleaned.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) ??
    cleaned.match(/[?&](?:q|ll)=(-?\d+\.\d+),(-?\d+\.\d+)/)
  if (urlMatch) {
    return { lat: Number(urlMatch[1]), lng: Number(urlMatch[2]) }
  }
  const pairMatch = cleaned.match(/(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)/)
  if (pairMatch) {
    const lat = Number(pairMatch[1])
    const lng = Number(pairMatch[2])
    if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
      return { lat, lng }
    }
  }
  return null
}

export function CoveragePage({
  useCases,
  uncoveredDemand,
  onRefreshUncoveredDemand,
  onOpenOnMap,
}: CoveragePageProps) {
  const [inputText, setInputText] = React.useState('-12.1225, -77.0289')
  const [radiusMeters, setRadiusMeters] = React.useState(200)
  const [isChecking, setIsChecking] = React.useState(false)
  const [result, setResult] = React.useState<FeasibilityResult | null>(null)
  const [lastCoords, setLastCoords] = React.useState<{ lat: number; lng: number } | null>(null)

  const handleCheck = async (e: React.FormEvent) => {
    e.preventDefault()
    const parsed = parseCoordinateInput(inputText)
    if (!parsed) {
      toast.error('Pega coordenadas "lat, lng" o un enlace de Google Maps válido.')
      return
    }

    try {
      setIsChecking(true)
      const response = await useCases.checkFeasibility(parsed.lat, parsed.lng, radiusMeters)
      setResult(response)
      setLastCoords(parsed)
      if (!response.hasCoverage) {
        const updated = await useCases.listUncoveredDemand(30).catch(() => null)
        if (updated) {
          onRefreshUncoveredDemand(updated)
        }
      }
    } catch {
      toast.error('No se pudo calcular la factibilidad comercial.')
    } finally {
      setIsChecking(false)
    }
  }

  return (
    <div className="w-full p-4 md:p-5 space-y-5">
      <form
        onSubmit={(e) => void handleCheck(e)}
        className="rounded-2xl border border-border bg-card p-5 space-y-4"
      >
        <div className="flex items-center gap-2">
          <Compass className="h-5 w-5 text-primary" />
          <div>
            <h2 className="text-sm font-bold text-foreground">
              Consultar cobertura comercial
            </h2>
            <p className="text-xs text-muted-foreground">
              Pega coordenadas &quot;lat, lng&quot; o un enlace de Google Maps para ubicar la caja
              NAP con puertos libres más cercana.
            </p>
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-3">
          <Input
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Ej. -12.1225, -77.0289 o https://maps.google.com/?q=..."
            className="flex-1 text-sm"
          />
          <select
            value={radiusMeters}
            onChange={(e) => setRadiusMeters(Number(e.target.value))}
            className="h-10 rounded-md border border-input bg-background px-3 text-xs"
          >
            <option value={150}>Radio 150 m</option>
            <option value={200}>Radio 200 m</option>
            <option value={300}>Radio 300 m</option>
            <option value={500}>Radio 500 m</option>
          </select>
          <Button type="submit" disabled={isChecking} className="shrink-0">
            <Search className="h-4 w-4 mr-1.5" />
            {isChecking ? 'Consultando...' : 'Consultar cobertura'}
          </Button>
        </div>

        {result && lastCoords && (
          <div
            className={`rounded-xl border p-4 space-y-3 ${
              result.hasCoverage
                ? 'border-emerald-500/40 bg-emerald-500/5'
                : 'border-rose-500/40 bg-rose-500/5'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {result.hasCoverage ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                ) : (
                  <XCircle className="h-5 w-5 text-rose-500" />
                )}
                <div>
                  <p className="text-sm font-bold text-foreground">
                    {result.hasCoverage ? 'Cobertura disponible' : 'Sin cobertura en este radio'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {result.recommendedNap
                      ? `NAP recomendada: ${result.recommendedNap.name} (${result.recommendedNap.freePorts} puertos libres · ~${result.recommendedNap.estimatedDropCableMeters} m drop)`
                      : 'Se registró esta consulta en el historial de demanda insatisfecha.'}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  onOpenOnMap({
                    napId: result.recommendedNap?.napId ?? undefined,
                    lat: lastCoords.lat,
                    lng: lastCoords.lng,
                  })
                }
              >
                <MapPin className="h-3.5 w-3.5 mr-1.5" />
                Ver en mapa
              </Button>
            </div>
          </div>
        )}
      </form>

      <section className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="border-b border-border px-4 py-3">
          <h3 className="text-sm font-bold text-foreground">
            Demanda insatisfecha (consultas sin cobertura)
          </h3>
          <p className="text-xs text-muted-foreground">
            Úsalo para planificar expansión de cajas NAP o nuevos troncales en zonas con solicitudes.
          </p>
        </div>
        <div className="md:hidden divide-y divide-border">
          {uncoveredDemand.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              No hay consultas sin cobertura registradas todavía.
            </div>
          ) : (
            uncoveredDemand.map((log) => (
              <div key={log.id} className="p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-semibold text-foreground">
                    {log.latitude.toFixed(5)}, {log.longitude.toFixed(5)}
                  </span>
                  <Badge variant="outline">{log.radiusMeters} m</Badge>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {new Date(log.queriedUtc).toLocaleString('es-PE')} ·{' '}
                  {log.nearestDistanceMeters !== null
                    ? `NAP más cercana a ${Math.round(log.nearestDistanceMeters)} m`
                    : 'Sin NAP cercana'}
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full h-9 text-xs"
                  onClick={() => onOpenOnMap({ lat: log.latitude, lng: log.longitude })}
                >
                  <MapPin className="h-3.5 w-3.5 mr-1.5 text-primary" />
                  Ver en mapa
                </Button>
              </div>
            ))
          )}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-muted/40 text-[11px] uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-semibold">Fecha</th>
                <th className="px-4 py-3 font-semibold">Coordenadas</th>
                <th className="px-4 py-3 font-semibold">Radio buscado</th>
                <th className="px-4 py-3 font-semibold">NAP más cercana</th>
                <th className="px-4 py-3 font-semibold text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {uncoveredDemand.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                    No hay consultas sin cobertura registradas todavía.
                  </td>
                </tr>
              ) : (
                uncoveredDemand.map((log) => (
                  <tr key={log.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 text-muted-foreground">
                      {new Date(log.queriedUtc).toLocaleString('es-PE')}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px]">
                      {log.latitude.toFixed(5)}, {log.longitude.toFixed(5)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="outline">{log.radiusMeters} m</Badge>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {log.nearestDistanceMeters !== null
                        ? `${Math.round(log.nearestDistanceMeters)} m`
                        : 'Sin NAP cercana'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 px-2 text-[11px]"
                        onClick={() =>
                          onOpenOnMap({ lat: log.latitude, lng: log.longitude })
                        }
                      >
                        <MapPin className="h-3.5 w-3.5 mr-1" />
                        Ver en mapa
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
