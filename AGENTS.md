# Reglas del Frontend — React + Vite + TypeScript (PWA)

Estas reglas complementan las reglas globales en [../AGENTS.md](../AGENTS.md).

## 1. Estilo de Código

- **PROHIBIDO escribir comentarios en el código** (`//`, `/* */`, `{/* */}`). Usar nombres de componentes, hooks, casos de uso y tipos completamente autoexplicativos.
- TypeScript estricto (`strict: true`), sin `any`.

## 2. Stack Visual y UI (Obligatorio)

- **Tailwind CSS + shadcn/ui:** usar Tailwind CSS junto con componentes de **shadcn/ui** como base del sistema de diseño, personalizando tokens, tipografía, radios y superficies para darle identidad propia al producto.
- **Tema Claro y Oscuro:** soporte completo para **Light Mode y Dark Mode** con selector accesible y persistencia de preferencia.
  - **Modo Claro:** alto contraste optimizado para técnicos trabajando bajo luz solar directa en exteriores.
  - **Modo Oscuro:** optimizado para monitoreo prolongado en oficina / NOC sin fatiga visual.
  - Los estilos del mapa (MapLibre GL JS) deben sincronizarse coherentemente con el tema activo.
- **PROHIBIDO usar emojis** en toda la aplicación (títulos, botones, badges, estados, alertas, empty states, toasts, código).
- **Iconografía (`lucide-react`):** usar exclusivamente `lucide-react` con tamaños y grosores de trazo consistentes.
- **Notificaciones (`sonner`):** usar exclusivamente `sonner` para toasts de éxito, advertencia, error y alertas operativas (sin `alert()`, sin librerías alternativas).

## 3. Dirección de Diseño, UX y UI

- **Nada de diseños genéricos de plantilla:** evitar el layout repetitivo de "sidebar gris genérica + 4 KPI cards idénticas + tabla plana" que tienen todos los sistemas administrativos.
- **Diseño espacial-primero (Map-First):** el mapa interactivo FTTH (MapLibre GL JS) es el centro de la experiencia; los controles, paneles de factibilidad, diagrama de puertos de cajas NAP y alertas deben integrarse como paneles flotantes, drawers o sheets contextuales fluidos y sin ruido visual.
- **UX intuitiva orientada al rol y velocidad:**
  - *Vendedor:* verificar factibilidad y ruta de cable drop en menos de 3 segundos desde coordenadas o dirección.
  - *Técnico en campo (PWA móvil):* controles grandes y cómodos para uso con una mano, acceso inmediato por GPS a la caja NAP más cercana, diagrama visual claro de 8/16 puertos (incluyendo sección para ONUs sin puerto asignado) y captura rápida de fotos.
  - *NOC / Oficina:* lectura inmediata del estado óptico (dBm) y diferenciación visual clara entre corte de fibra (`LOS`) y corte eléctrico (`Power fail`).
- **Calidad visual:** jerarquía tipográfica nítida, espaciado intencional, estados de carga (skeletons), estados vacíos útiles y microinteracciones sutiles sin recargar el rendimiento en móviles.

## 4. Clean Architecture + Screaming Architecture en Frontend

El frontend debe separar estrictamente el dominio, la aplicación, la infraestructura y la presentación, organizando las capacidades alrededor del negocio FTTH:

```text
src/
├── core/
│   ├── domain/
│   │   ├── factibilidad/
│   │   ├── planta-externa/
│   │   ├── red-optica/
│   │   ├── monitoreo-caidas/
│   │   └── tenants/
│   └── application/
│       ├── ports/
│       ├── factibilidad/
│       ├── planta-externa/
│       ├── red-optica/
│       ├── monitoreo-caidas/
│       └── tenants/
├── infrastructure/
│   ├── http/
│   ├── geo/
│   ├── pwa/
│   └── repositories/
└── presentation/
    ├── design-system/
    │   ├── components/
    │   └── theme/
    ├── features/
    │   ├── factibilidad/
    │   ├── planta-externa/
    │   ├── diagrama-nap/
    │   ├── monitoreo-caidas/
    │   ├── modo-campo/
    │   └── administracion-tenant/
    └── layouts/
```

- `core/domain`: entidades, modelos de dominio, reglas puras (ej. clasificación de potencia óptica dBm, disponibilidad de puertos NAP) y tipos. Sin dependencias de React ni librerías externas.
- `core/application`: casos de uso e interfaces de repositorios/servicios (`ports`).
- `infrastructure`: clientes HTTP hacia nuestra API backend (nunca directo a SmartOLT), adaptadores de Turf.js/OSRM, geolocalización, almacenamiento offline PWA e implementaciones de repositorios.
- `presentation`: componentes React + shadcn/ui, hooks de UI, proveedor de tema claro/oscuro, integración de `sonner` y vistas organizadas por feature de negocio. Los componentes nunca hacen `fetch` directo ni contienen reglas de negocio puras.
