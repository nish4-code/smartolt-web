import * as React from 'react'
import { LocateFixed, PlusSquare, Save } from 'lucide-react'
import type { CreateNapBoxPayload } from '@/core/domain/outside-plant/models'
import { Button } from '@/presentation/design-system/components/button'
import { Input } from '@/presentation/design-system/components/input'
import { PanelHeader } from '@/presentation/design-system/components/panel-header'
import { ScrollArea } from '@/presentation/design-system/components/scroll-area'
import { cn } from '@/presentation/design-system/cn'

interface CreateNapPanelProps {
  latitude: string
  longitude: string
  defaultCapacity: number
  isSaving: boolean
  onChangeLatitude: (value: string) => void
  onChangeLongitude: (value: string) => void
  onUseCurrentGps: () => void
  onSubmit: (payload: CreateNapBoxPayload) => Promise<void>
  onCancel: () => void
}

export function CreateNapPanel({
  latitude,
  longitude,
  defaultCapacity,
  isSaving,
  onChangeLatitude,
  onChangeLongitude,
  onUseCurrentGps,
  onSubmit,
  onCancel,
}: CreateNapPanelProps) {
  const [name, setName] = React.useState('')
  const [zoneName, setZoneName] = React.useState('Sector Norte')
  const [portCapacity, setPortCapacity] = React.useState(defaultCapacity)
  const [fieldNote, setFieldNote] = React.useState('')

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const lat = Number(latitude)
    const lng = Number(longitude)
    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      return
    }

    await onSubmit({
      name: name.trim(),
      zoneName: zoneName.trim() || 'General',
      portCapacity,
      latitude: lat,
      longitude: lng,
      fieldNote: fieldNote.trim() || null,
    })
  }

  return (
    <aside className="flex h-full w-full flex-col bg-card">
      <PanelHeader
        icon={PlusSquare}
        title="Nueva caja NAP"
        subtitle="Haz clic en el mapa o captura tu GPS para posicionarla"
        onClose={onCancel}
      />

      <ScrollArea className="flex-1 px-5 py-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="w-full"
            onClick={onUseCurrentGps}
          >
            <LocateFixed className="h-4 w-4 text-primary" />
            Usar mi ubicación GPS actual
          </Button>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-muted-foreground">Latitud</label>
              <Input
                value={latitude}
                onChange={(e) => onChangeLatitude(e.target.value)}
                placeholder="-12.1225"
                className="font-mono text-xs"
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-muted-foreground">Longitud</label>
              <Input
                value={longitude}
                onChange={(e) => onChangeLongitude(e.target.value)}
                placeholder="-77.0289"
                className="font-mono text-xs"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-muted-foreground">Nombre de la caja</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. NAP-N04-D"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-muted-foreground">Zona o sector</label>
            <Input
              value={zoneName}
              onChange={(e) => setZoneName(e.target.value)}
              placeholder="Ej. Sector Norte"
              required
            />
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Capacidad de puertos</span>
            <div className="inline-flex rounded-lg border border-border bg-secondary/70 p-0.5">
              {[4, 8, 16, 32].map((cap) => (
                <button
                  key={cap}
                  type="button"
                  onClick={() => setPortCapacity(cap)}
                  className={cn(
                    'cursor-pointer rounded-md px-2.5 py-1 font-mono text-xs font-semibold transition-all',
                    portCapacity === cap
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {cap}P
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-muted-foreground">
              Nota de campo (opcional)
            </label>
            <Input
              value={fieldNote}
              onChange={(e) => setFieldNote(e.target.value)}
              placeholder="Poste de concreto esquina con av. principal"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2">
            <Button type="button" variant="outline" size="lg" onClick={onCancel}>
              Cancelar
            </Button>
            <Button
              type="submit"
              size="lg"
              disabled={isSaving || !name.trim() || !latitude.trim() || !longitude.trim()}
            >
              <Save className="h-4 w-4" />
              {isSaving ? 'Guardando...' : 'Crear caja'}
            </Button>
          </div>
        </form>
      </ScrollArea>
    </aside>
  )
}
