import * as React from 'react'
import {
  Camera,
  Check,
  Copy,
  FileText,
  MapPin,
  Package,
  Printer,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import type { FtthUseCases } from '@/core/application/outside-plant/ftthUseCases'
import type {
  SupportTicket,
  TicketPhoto,
} from '@/core/domain/outside-plant/models'
import { compressFieldPhoto } from '@/infrastructure/media/imageCompressor'
import { Badge } from '@/presentation/design-system/components/badge'
import { Button } from '@/presentation/design-system/components/button'
import type { MapDeepLinkTarget } from '@/presentation/navigation/useAppRouter'

interface TicketReportModalProps {
  ticket: SupportTicket
  useCases: FtthUseCases
  onClose: () => void
  onOpenOnMap: (target: MapDeepLinkTarget) => void
  onPhotosChanged: () => void
}

export function TicketReportModal({
  ticket,
  useCases,
  onClose,
  onOpenOnMap,
  onPhotosChanged,
}: TicketReportModalProps) {
  const [photos, setPhotos] = React.useState<TicketPhoto[]>([])
  const [photoUrls, setPhotoUrls] = React.useState<Record<string, string>>({})
  const [isLoadingPhotos, setIsLoadingPhotos] = React.useState(true)
  const [isUploading, setIsUploading] = React.useState(false)
  const [copied, setCopied] = React.useState(false)
  const fileInputRef = React.useRef<HTMLInputElement | null>(null)

  React.useEffect(() => {
    let active = true
    const createdUrls: string[] = []

    const loadPhotos = async () => {
      try {
        setIsLoadingPhotos(true)
        const list = await useCases.listTicketPhotos(ticket.id)
        if (!active) {
          return
        }
        setPhotos(list)

        const entries = await Promise.all(
          list.map(async (photo) => {
            try {
              const url = await useCases.fetchTicketPhotoBlobUrl(photo.id)
              createdUrls.push(url)
              return [photo.id, url] as const
            } catch {
              return [photo.id, ''] as const
            }
          }),
        )

        if (active) {
          setPhotoUrls(Object.fromEntries(entries.filter(([, url]) => Boolean(url))))
        }
      } catch {
        if (active) {
          toast.error('No se pudieron cargar las fotos del reporte.')
        }
      } finally {
        if (active) {
          setIsLoadingPhotos(false)
        }
      }
    }

    void loadPhotos()

    return () => {
      active = false
      for (const url of createdUrls) {
        URL.revokeObjectURL(url)
      }
    }
  }, [ticket.id, useCases])

  const handleUploadFiles = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? [])
    if (files.length === 0) {
      return
    }
    try {
      setIsUploading(true)
      for (const rawFile of files) {
        const compressed = await compressFieldPhoto(rawFile)
        const uploaded = await useCases.uploadTicketPhoto(ticket.id, compressed, null)
        const blobUrl = await useCases.fetchTicketPhotoBlobUrl(uploaded.id)
        setPhotos((prev) => [uploaded, ...prev])
        setPhotoUrls((prev) => ({ ...prev, [uploaded.id]: blobUrl }))
      }
      onPhotosChanged()
      toast.success('Evidencia fotográfica agregada al reporte.')
    } catch (error) {
      toast.error(
        error instanceof Error && error.message ? error.message : 'No se pudo subir la imagen.',
      )
    } finally {
      setIsUploading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handleDeletePhoto = async (photoId: string) => {
    try {
      await useCases.deleteTicketPhoto(photoId)
      setPhotos((prev) => prev.filter((p) => p.id !== photoId))
      onPhotosChanged()
      toast.success('Foto eliminada del reporte.')
    } catch {
      toast.error('No se pudo eliminar la foto.')
    }
  }

  const buildPlainTextReport = () => {
    const lines = [
      `REPORTE DE CIERRE · ${ticket.code}`,
      `Título: ${ticket.title}`,
      ticket.customerName ? `Cliente: ${ticket.customerName}` : null,
      ticket.customerPhone ? `Teléfono: ${ticket.customerPhone}` : null,
      ticket.address ? `Dirección: ${ticket.address}` : null,
      `Categoría: ${ticket.category} | Prioridad: ${ticket.priority}`,
      `Técnico: ${ticket.assignedToName ?? 'Sin asignar'}`,
      ticket.referenceLabel ? `Referencia: ${ticket.referenceLabel}` : null,
      ticket.latitude !== null && ticket.longitude !== null
        ? `Ubicación: https://www.google.com/maps?q=${ticket.latitude},${ticket.longitude}`
        : null,
      `Creado: ${new Date(ticket.createdUtc).toLocaleString('es-PE')}`,
      ticket.resolvedUtc
        ? `Finalizado: ${new Date(ticket.resolvedUtc).toLocaleString('es-PE')}`
        : null,
      '',
      `En qué quedó: ${ticket.workOutcome ?? 'Trabajo finalizado'}`,
      ticket.finalRxSignalDbm !== null
        ? `Potencia Rx final: ${ticket.finalRxSignalDbm.toFixed(2)} dBm`
        : null,
      `Detalle del trabajo: ${ticket.resolutionNote ?? '-'}`,
      '',
      'Materiales utilizados:',
      ...(ticket.materialsUsed.length > 0
        ? ticket.materialsUsed.map((m) => `- ${m.name}: ${m.quantity} ${m.unit}`)
        : ['- Sin materiales registrados']),
      '',
      `Evidencia fotográfica: ${photos.length} imagen(es) adjunta(s).`,
    ].filter((line): line is string => line !== null)

    return lines.join('\n')
  }

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(buildPlainTextReport())
      setCopied(true)
      toast.success('Reporte copiado al portapapeles.')
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('No se pudo copiar el reporte.')
    }
  }

  const handlePrintReport = () => {
    const popup = window.open('', '_blank', 'width=900,height=720')
    if (!popup) {
      toast.error('Permite ventanas emergentes para imprimir el reporte.')
      return
    }

    const materialsHtml =
      ticket.materialsUsed.length > 0
        ? `<table><thead><tr><th>Material</th><th>Cantidad</th><th>Unidad</th></tr></thead><tbody>${ticket.materialsUsed
            .map(
              (m) =>
                `<tr><td>${m.name}</td><td>${m.quantity}</td><td>${m.unit}</td></tr>`,
            )
            .join('')}</tbody></table>`
        : '<p>Sin materiales registrados.</p>'

    const photosHtml =
      photos.length > 0
        ? `<div class="photos">${photos
            .map((p) => {
              const url = photoUrls[p.id]
              return url ? `<img src="${url}" alt="Evidencia" />` : ''
            })
            .join('')}</div>`
        : '<p>Sin imágenes adjuntas.</p>'

    popup.document.write(`<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<title>Reporte ${ticket.code}</title>
<style>
  body { font-family: system-ui, sans-serif; padding: 28px; color: #181411; line-height: 1.5; }
  h1 { margin: 0 0 4px; color: #ea580c; font-size: 22px; }
  .meta { font-size: 13px; color: #57534e; margin-bottom: 20px; }
  .box { border: 1px solid #e5ddd5; border-radius: 10px; padding: 14px; margin-bottom: 14px; }
  .box h2 { margin: 0 0 8px; font-size: 14px; text-transform: uppercase; color: #ea580c; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th, td { border-bottom: 1px solid #e5ddd5; padding: 8px; text-align: left; }
  .photos { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
  .photos img { width: 100%; max-height: 240px; object-fit: cover; border-radius: 8px; border: 1px solid #e5ddd5; }
</style>
</head>
<body>
  <h1>Reporte de Cierre · ${ticket.code}</h1>
  <div class="meta">
    <strong>${ticket.title}</strong><br />
    ${ticket.customerName ? `Cliente: ${ticket.customerName}${ticket.customerPhone ? ` (${ticket.customerPhone})` : ''}<br />` : ''}
    ${ticket.address ? `Dirección: ${ticket.address}<br />` : ''}
    Categoría: ${ticket.category} · Prioridad: ${ticket.priority} · Técnico: ${ticket.assignedToName ?? 'Sin asignar'}<br />
    Creado: ${new Date(ticket.createdUtc).toLocaleString('es-PE')} · Finalizado: ${ticket.resolvedUtc ? new Date(ticket.resolvedUtc).toLocaleString('es-PE') : '-'}
  </div>
  <div class="box">
    <h2>En qué quedó</h2>
    <p>${ticket.workOutcome ?? 'Trabajo finalizado'}${ticket.finalRxSignalDbm !== null ? ` · <strong>Potencia Rx final: ${ticket.finalRxSignalDbm.toFixed(2)} dBm</strong>` : ''}</p>
    <h2>Detalle técnico</h2>
    <p>${ticket.resolutionNote ?? '-'}</p>
  </div>
  <div class="box">
    <h2>Materiales utilizados</h2>
    ${materialsHtml}
  </div>
  <div class="box">
    <h2>Evidencia fotográfica</h2>
    ${photosHtml}
  </div>
</body>
</html>`)
    popup.document.close()
    popup.focus()
    window.setTimeout(() => popup.print(), 350)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[1px]">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col rounded-2xl border border-border bg-card shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5 bg-muted/30">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <FileText className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-primary">{ticket.code}</span>
                <Badge variant="emerald">Reporte de Cierre</Badge>
              </div>
              <h3 className="truncate text-sm font-bold text-foreground">{ticket.title}</h3>
            </div>
          </div>
          <Button size="icon" variant="ghost" className="h-8 w-8" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="rounded-xl border border-border bg-muted/30 p-2.5">
              <p className="text-[10px] text-muted-foreground">Técnico</p>
              <p className="font-semibold text-foreground truncate">
                {ticket.assignedToName ?? 'Sin asignar'}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-muted/30 p-2.5">
              <p className="text-[10px] text-muted-foreground">Categoría</p>
              <p className="font-semibold text-foreground">{ticket.category}</p>
            </div>
            <div className="rounded-xl border border-border bg-muted/30 p-2.5">
              <p className="text-[10px] text-muted-foreground">Creado</p>
              <p className="font-semibold text-foreground">
                {new Date(ticket.createdUtc).toLocaleDateString('es-PE')}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-muted/30 p-2.5">
              <p className="text-[10px] text-muted-foreground">Finalizado</p>
              <p className="font-semibold text-emerald-600 dark:text-emerald-400">
                {ticket.resolvedUtc
                  ? new Date(ticket.resolvedUtc).toLocaleDateString('es-PE')
                  : '-'}
              </p>
            </div>
          </div>

          {(ticket.customerName || ticket.address || ticket.finalRxSignalDbm !== null) && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              {ticket.customerName && (
                <div className="rounded-xl border border-border bg-muted/20 p-2.5">
                  <p className="text-[10px] text-muted-foreground">Cliente</p>
                  <p className="font-semibold text-foreground">{ticket.customerName}</p>
                  {ticket.customerPhone && (
                    <p className="text-[11px] text-muted-foreground">{ticket.customerPhone}</p>
                  )}
                </div>
              )}
              {ticket.address && (
                <div className="rounded-xl border border-border bg-muted/20 p-2.5">
                  <p className="text-[10px] text-muted-foreground">Dirección</p>
                  <p className="font-medium text-foreground">{ticket.address}</p>
                </div>
              )}
              {ticket.finalRxSignalDbm !== null && (
                <div className="rounded-xl border border-border bg-muted/20 p-2.5">
                  <p className="text-[10px] text-muted-foreground">Potencia Rx final</p>
                  <p className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    {ticket.finalRxSignalDbm.toFixed(2)} dBm
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wide text-primary">
              En qué se quedó
            </p>
            <p className="text-sm font-semibold text-foreground">
              {ticket.workOutcome ?? 'Trabajo finalizado'}
            </p>
            <p className="text-xs text-muted-foreground whitespace-pre-line">
              {ticket.resolutionNote ?? 'Sin detalle adicional.'}
            </p>
          </div>

          <div className="rounded-xl border border-border p-4 space-y-2.5">
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-primary" />
              <h4 className="text-xs font-bold uppercase tracking-wide text-foreground">
                Materiales utilizados ({ticket.materialsUsed.length})
              </h4>
            </div>
            {ticket.materialsUsed.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No se registraron materiales consumidos en este ticket.
              </p>
            ) : (
              <div className="divide-y divide-border rounded-lg border border-border">
                {ticket.materialsUsed.map((item, idx) => (
                  <div
                    key={`${item.name}-${idx}`}
                    className="flex items-center justify-between px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-foreground">{item.name}</span>
                    <Badge variant="secondary" className="font-mono">
                      {item.quantity} {item.unit}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-border p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Camera className="h-4 w-4 text-primary" />
                <h4 className="text-xs font-bold uppercase tracking-wide text-foreground">
                  Evidencia fotográfica ({photos.length}/5)
                </h4>
              </div>
              {photos.length < 5 && (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => void handleUploadFiles(e)}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 text-[11px]"
                    disabled={isUploading}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="h-3 w-3 mr-1" />
                    {isUploading ? 'Subiendo...' : 'Agregar fotos'}
                  </Button>
                </>
              )}
            </div>

            {isLoadingPhotos ? (
              <p className="text-xs text-muted-foreground">Cargando imágenes...</p>
            ) : photos.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Sin fotos adjuntas todavía. Puedes subir evidencia del trabajo terminado.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {photos.map((photo) => (
                  <div
                    key={photo.id}
                    className="group relative aspect-video overflow-hidden rounded-xl border border-border bg-muted"
                  >
                    {photoUrls[photo.id] ? (
                      <img
                        src={photoUrls[photo.id]}
                        alt={photo.note ?? 'Evidencia'}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[11px] text-muted-foreground">
                        Sin vista previa
                      </div>
                    )}
                    <button
                      type="button"
                      title="Eliminar foto"
                      onClick={() => void handleDeletePhoto(photo.id)}
                      className="absolute top-1.5 right-1.5 rounded-lg bg-black/65 p-1 text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-3 bg-muted/20">
          <div>
            {(ticket.napBoxId ||
              ticket.onuId ||
              (ticket.latitude !== null && ticket.longitude !== null)) && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="text-xs"
                onClick={() => {
                  onClose()
                  onOpenOnMap({
                    napId: ticket.napBoxId,
                    onuId: ticket.onuId,
                    lat: ticket.latitude,
                    lng: ticket.longitude,
                  })
                }}
              >
                <MapPin className="h-3.5 w-3.5 mr-1.5 text-primary" />
                Ver en mapa
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="text-xs"
              onClick={() => void handleCopySummary()}
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 mr-1.5 text-emerald-500" />
              ) : (
                <Copy className="h-3.5 w-3.5 mr-1.5" />
              )}
              {copied ? 'Copiado' : 'Copiar resumen'}
            </Button>
            <Button
              type="button"
              size="sm"
              className="text-xs"
              onClick={handlePrintReport}
            >
              <Printer className="h-3.5 w-3.5 mr-1.5" />
              Imprimir / PDF
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
