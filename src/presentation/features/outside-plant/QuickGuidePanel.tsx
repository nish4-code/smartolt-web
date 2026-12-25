import {
  Activity,
  AlertTriangle,
  Compass,
  Cpu,
  HelpCircle,
  Layers,
  MousePointer2,
  Move,
  PackagePlus,
  PlusSquare,
  Route,
} from 'lucide-react'
import { PanelHeader } from '@/presentation/design-system/components/panel-header'
import { ScrollArea } from '@/presentation/design-system/components/scroll-area'

interface QuickGuidePanelProps {
  onClose: () => void
}

export function QuickGuidePanel({ onClose }: QuickGuidePanelProps) {
  return (
    <aside className="flex h-full w-full flex-col bg-card">
      <PanelHeader
        icon={HelpCircle}
        title="Guía rápida de uso"
        subtitle="Qué significa cada elemento y cómo usar las herramientas"
        onClose={onClose}
      />

      <ScrollArea className="flex-1 px-5 py-4">
        <div className="space-y-4">
          <section className="space-y-2.5 rounded-xl border border-border bg-muted/30 p-3.5">
            <h3 className="font-display text-xs font-bold text-foreground">
              1. Qué ves en el mapa
            </h3>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li className="flex items-start gap-2.5">
                <Layers className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                <span>
                  <strong className="text-foreground">Cajas NAP (etiquetas con puertos):</strong>{' '}
                  muestran cuántos puertos libres tienen (ej. <span className="font-mono">3/8</span>).
                  Haz clic en una caja para ver sus puertos, editarla o moverla.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>
                  <strong className="text-foreground">Puntos de clientes (ONUs):</strong> círculos
                  coloreados según su estado (verde normal, amarillo señal baja, rojo corte de
                  fibra, ámbar sin luz). Haz clic para ver su potencia y gráfica de 7 días.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Route className="mt-0.5 h-4 w-4 shrink-0 text-sky-500" />
                <span>
                  <strong className="text-foreground">Líneas de colores:</strong> son tus rutas de
                  fibra óptica. Más gruesa significa más hilos (48H troncal, 24H distribución, 12H
                  ramal).
                </span>
              </li>
            </ul>
          </section>

          <section className="space-y-2.5 rounded-xl border border-border bg-muted/30 p-3.5">
            <h3 className="font-display text-xs font-bold text-foreground">
              2. Barra superior de herramientas
            </h3>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li className="flex items-start gap-2.5">
                <MousePointer2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>
                  <strong className="text-foreground">Explorar:</strong> modo normal para moverte
                  por el mapa y abrir cajas o clientes al hacer clic.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <PlusSquare className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>
                  <strong className="text-foreground">Nueva NAP:</strong> haz clic en cualquier
                  calle para crear una caja manual. SmartOLT nunca la borrará al sincronizar.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Route className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>
                  <strong className="text-foreground">Trazar fibra:</strong> marca 2 o más postes y
                  el sistema ajusta el cable automáticamente a las calles.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <PackagePlus className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>
                  <strong className="text-foreground">Reserva:</strong> toca un poste o usa tu GPS
                  para guardar cuántos metros de cable sobrante hay en ese punto.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Compass className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>
                  <strong className="text-foreground">Cobertura:</strong> pega un enlace de Google
                  Maps o haz clic en la casa de un prospecto para ver la NAP más cercana y los
                  metros de cable drop.
                </span>
              </li>
            </ul>
          </section>

          <section className="space-y-2.5 rounded-xl border border-border bg-muted/30 p-3.5">
            <h3 className="font-display text-xs font-bold text-foreground">
              3. Mover cajas y filtrar fallas
            </h3>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li className="flex items-start gap-2.5">
                <Move className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>
                  <strong className="text-foreground">Reubicar una NAP:</strong> abre cualquier caja
                  y pulsa <em>Mover en mapa</em>. Luego arrastra su etiqueta o haz clic en el nuevo
                  lugar.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Activity className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                <span>
                  <strong className="text-foreground">Filtros rápidos (abajo):</strong> haz clic en{' '}
                  <em>Degradada</em>, <em>LOS</em> o <em>Sin energía</em> para ver solo los clientes
                  con ese problema.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                <span>
                  <strong className="text-foreground">Alertas:</strong> agrupa caídas masivas por
                  caja NAP y por puerto PON, diferenciando corte de fibra frente a apagón eléctrico.
                </span>
              </li>
            </ul>
          </section>
        </div>
      </ScrollArea>
    </aside>
  )
}
