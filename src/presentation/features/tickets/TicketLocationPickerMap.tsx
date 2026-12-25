import * as React from 'react'
import * as maplibregl from 'maplibre-gl'
import { LocateFixed, MapPin, Trash2 } from 'lucide-react'
import { Button } from '@/presentation/design-system/components/button'
import { useTheme } from '@/presentation/design-system/theme/ThemeProvider'

interface TicketLocationPickerMapProps {
  latitude: number | null
  longitude: number | null
  onChangeLocation: (lat: number | null, lng: number | null) => void
}

function getStyleUrl(theme: 'light' | 'dark'): string {
  return theme === 'dark'
    ? 'https://tiles.openfreemap.org/styles/dark'
    : 'https://tiles.openfreemap.org/styles/liberty'
}

export function TicketLocationPickerMap({
  latitude,
  longitude,
  onChangeLocation,
}: TicketLocationPickerMapProps) {
  const { theme } = useTheme()
  const containerRef = React.useRef<HTMLDivElement | null>(null)
  const mapRef = React.useRef<maplibregl.Map | null>(null)
  const markerRef = React.useRef<maplibregl.Marker | null>(null)
  const onChangeRef = React.useRef(onChangeLocation)
  onChangeRef.current = onChangeLocation

  React.useEffect(() => {
    if (!containerRef.current) {
      return
    }

    const initialCenter: [number, number] =
      latitude !== null && longitude !== null ? [longitude, latitude] : [-77.0289, -12.1225]

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: getStyleUrl(theme),
      center: initialCenter,
      zoom: latitude !== null && longitude !== null ? 16 : 14.2,
      attributionControl: { compact: true },
    })

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right')

    map.on('click', (event) => {
      const nextLat = Number(event.lngLat.lat.toFixed(6))
      const nextLng = Number(event.lngLat.lng.toFixed(6))
      onChangeRef.current(nextLat, nextLng)
    })

    mapRef.current = map

    return () => {
      markerRef.current?.remove()
      markerRef.current = null
      map.remove()
      mapRef.current = null
    }
  }, [theme])

  React.useEffect(() => {
    const map = mapRef.current
    if (!map) {
      return
    }

    if (latitude === null || longitude === null) {
      markerRef.current?.remove()
      markerRef.current = null
      return
    }

    if (!markerRef.current) {
      markerRef.current = new maplibregl.Marker({ color: '#ea580c', draggable: true })
        .setLngLat([longitude, latitude])
        .addTo(map)

      markerRef.current.on('dragend', () => {
        const pos = markerRef.current?.getLngLat()
        if (pos) {
          onChangeRef.current(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)))
        }
      })
    } else {
      markerRef.current.setLngLat([longitude, latitude])
    }

    map.easeTo({ center: [longitude, latitude], duration: 350 })
  }, [latitude, longitude])

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      return
    }
    navigator.geolocation.getCurrentPosition((pos) => {
      onChangeLocation(
        Number(pos.coords.latitude.toFixed(6)),
        Number(pos.coords.longitude.toFixed(6)),
      )
    })
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-primary" />
          Ubicación en mapa (haz clic o arrastra el pin)
        </label>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7 px-2 text-[11px]"
            onClick={handleUseGps}
          >
            <LocateFixed className="h-3 w-3 mr-1 text-primary" />
            Mi GPS
          </Button>
          {latitude !== null && longitude !== null && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 px-2 text-[11px] text-rose-500"
              onClick={() => onChangeLocation(null, null)}
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          )}
        </div>
      </div>

      <div
        ref={containerRef}
        className="h-48 w-full rounded-xl border border-border overflow-hidden"
      />

      <p className="text-[11px] text-muted-foreground font-mono">
        {latitude !== null && longitude !== null
          ? `Pin seleccionado: ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`
          : 'Sin ubicación seleccionada todavía. Haz clic en el mapa para fijar el punto.'}
      </p>
    </div>
  )
}
