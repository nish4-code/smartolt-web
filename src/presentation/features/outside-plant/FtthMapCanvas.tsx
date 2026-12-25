import * as React from 'react'
import * as maplibregl from 'maplibre-gl'
import type {
  CabinetSummary,
  CableReserve,
  FeasibilityResult,
  FiberRoute,
  NapSummary,
  OltSummary,
  OnuGeoJsonCollection,
  OnuGeoJsonProperties,
  OnuMapState,
  TopologyNodeOption,
} from '@/core/domain/outside-plant/models'
import type { AppTheme } from '@/presentation/design-system/theme/ThemeProvider'

export interface VisibleMapLayers {
  fiberRoutes: boolean
  cabinets: boolean
  reserves: boolean
  onus: boolean
}

export type MapToolMode =
  | 'explore'
  | 'create-nap'
  | 'move-nap'
  | 'fiber'
  | 'reserve'
  | 'coverage'

interface FtthMapCanvasProps {
  theme: AppTheme
  olts: OltSummary[]
  napBoxes: NapSummary[]
  onusGeoJson: OnuGeoJsonCollection | null
  onuStatusFilter: OnuMapState | 'All'
  cabinets: CabinetSummary[]
  fiberRoutes: FiberRoute[]
  highlightedRouteIds: string[]
  selectableNodeKeys: Set<string> | null
  cableReserves: CableReserve[]
  layers: VisibleMapLayers
  selectedNapId: string | null
  selectedOnuId: string | null
  isMovingSelectedNap: boolean
  pendingNewNapCoordinate: { lat: number; lng: number } | null
  feasibility: FeasibilityResult | null
  streetDropRoute: [number, number][] | null
  draftFiberWaypoints: [number, number][]
  draftFiberPolyline: [number, number][]
  mapTool: MapToolMode
  focusCoordinate: { lat: number; lng: number; zoom?: number } | null
  onSelectNap: (nap: NapSummary) => void
  onSelectCabinet: (cabinet: CabinetSummary) => void
  onPickTopologyNode: (node: TopologyNodeOption) => void
  onSelectOnu: (onu: OnuGeoJsonProperties) => void
  onSelectFiberRoute: (route: FiberRoute) => void
  onMoveNapLocation: (napId: string, lat: number, lng: number) => void
  onMapClick: (lat: number, lng: number) => void
}

function getBaseStyleUrl(theme: AppTheme): string {
  return theme === 'dark'
    ? 'https://tiles.openfreemap.org/styles/dark'
    : 'https://tiles.openfreemap.org/styles/positron'
}

function createCirclePolygon(
  lat: number,
  lng: number,
  radiusMeters: number,
  steps = 48,
): [number, number][] {
  const coords: [number, number][] = []
  const latDelta = radiusMeters / 111320
  const lngDelta = radiusMeters / (111320 * Math.cos((lat * Math.PI) / 180))

  for (let i = 0; i <= steps; i++) {
    const angle = (i / steps) * 2 * Math.PI
    coords.push([lng + lngDelta * Math.cos(angle), lat + latDelta * Math.sin(angle)])
  }

  return coords
}

function getNapStateColors(state: NapSummary['operationalState']) {
  switch (state) {
    case 'FiberCut':
      return {
        bg: '#be123c',
        border: '#fda4af',
        ring: 'rgba(244,63,94,0.38)',
        dot: '#fecdd3',
        text: '#ffffff',
      }
    case 'PowerOutage':
      return {
        bg: '#b45309',
        border: '#fcd34d',
        ring: 'rgba(245,158,11,0.36)',
        dot: '#fef08a',
        text: '#ffffff',
      }
    case 'Full':
      return {
        bg: '#334155',
        border: '#fb7185',
        ring: 'rgba(244,63,94,0.22)',
        dot: '#fb7185',
        text: '#f8fafc',
      }
    default:
      return {
        bg: '#047857',
        border: '#6ee7b7',
        ring: 'rgba(16,185,129,0.28)',
        dot: '#a7f3d0',
        text: '#ffffff',
      }
  }
}

export function FtthMapCanvas({
  theme,
  olts,
  napBoxes,
  onusGeoJson,
  onuStatusFilter,
  cabinets,
  fiberRoutes,
  highlightedRouteIds,
  selectableNodeKeys,
  cableReserves,
  layers,
  selectedNapId,
  selectedOnuId,
  isMovingSelectedNap,
  pendingNewNapCoordinate,
  feasibility,
  streetDropRoute,
  draftFiberWaypoints,
  draftFiberPolyline,
  mapTool,
  focusCoordinate,
  onSelectNap,
  onSelectCabinet,
  onPickTopologyNode,
  onSelectOnu,
  onSelectFiberRoute,
  onMoveNapLocation,
  onMapClick,
}: FtthMapCanvasProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null)
  const mapRef = React.useRef<maplibregl.Map | null>(null)
  const markersRef = React.useRef<maplibregl.Marker[]>([])
  const previousThemeRef = React.useRef<AppTheme>(theme)
  const [styleRevision, setStyleRevision] = React.useState(0)
  const onMapClickRef = React.useRef(onMapClick)
  const onSelectOnuRef = React.useRef(onSelectOnu)
  const onSelectFiberRouteRef = React.useRef(onSelectFiberRoute)
  const mapToolRef = React.useRef(mapTool)
  const onusByIdRef = React.useRef<Map<string, OnuGeoJsonProperties>>(new Map())
  const routesByIdRef = React.useRef<Map<string, FiberRoute>>(new Map())

  React.useEffect(() => {
    onMapClickRef.current = onMapClick
  }, [onMapClick])

  React.useEffect(() => {
    onSelectOnuRef.current = onSelectOnu
  }, [onSelectOnu])

  React.useEffect(() => {
    onSelectFiberRouteRef.current = onSelectFiberRoute
  }, [onSelectFiberRoute])

  React.useEffect(() => {
    mapToolRef.current = mapTool
  }, [mapTool])

  React.useEffect(() => {
    const lookup = new Map<string, OnuGeoJsonProperties>()
    for (const feature of onusGeoJson?.features ?? []) {
      lookup.set(feature.properties.id, feature.properties)
    }
    onusByIdRef.current = lookup
  }, [onusGeoJson])

  React.useEffect(() => {
    const lookup = new Map<string, FiberRoute>()
    for (const route of fiberRoutes) {
      lookup.set(route.id, route)
    }
    routesByIdRef.current = lookup
  }, [fiberRoutes])

  const syncVectorLayers = React.useCallback(
    (map: maplibregl.Map) => {
      try {
        const highlightedSet = new Set(highlightedRouteIds)
        const routeFeatures = layers.fiberRoutes
          ? fiberRoutes
              .filter((r) => r.coordinates.length >= 2)
              .map((route) => ({
                type: 'Feature' as const,
                properties: {
                  id: route.id,
                  name: route.name,
                  strands: route.strandCount,
                  routeType: route.routeType === 'Troncal' ? 'Troncal' : 'Distribucion',
                  highlighted: highlightedSet.has(route.id) ? 1 : 0,
                },
                geometry: {
                  type: 'LineString' as const,
                  coordinates: route.coordinates,
                },
              }))
          : []

        const routesGeoJson = {
          type: 'FeatureCollection' as const,
          features: routeFeatures,
        }

        const routesSource = map.getSource('fiber-routes') as
          | maplibregl.GeoJSONSource
          | undefined
        if (routesSource) {
          routesSource.setData(routesGeoJson)
        } else {
          map.addSource('fiber-routes', { type: 'geojson', data: routesGeoJson })
          map.addLayer({
            id: 'fiber-routes-casing',
            type: 'line',
            source: 'fiber-routes',
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: {
              'line-color': theme === 'dark' ? '#08111b' : '#ffffff',
              'line-width': [
                'case',
                ['==', ['get', 'routeType'], 'Troncal'],
                ['match', ['get', 'strands'], 96, 9.5, 48, 8.5, 7],
                ['match', ['get', 'strands'], 24, 5.5, 4.8],
              ],
              'line-opacity': 0.85,
            },
          })
          map.addLayer({
            id: 'fiber-routes-troncal',
            type: 'line',
            source: 'fiber-routes',
            filter: ['==', ['get', 'routeType'], 'Troncal'],
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: {
              'line-color': [
                'match',
                ['get', 'strands'],
                96,
                '#2563eb',
                48,
                '#0284c7',
                '#06b6d4',
              ],
              'line-width': ['match', ['get', 'strands'], 96, 6, 48, 5, 4],
              'line-opacity': 0.96,
            },
          })
          map.addLayer({
            id: 'fiber-routes-line',
            type: 'line',
            source: 'fiber-routes',
            filter: ['!=', ['get', 'routeType'], 'Troncal'],
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: {
              'line-color': ['match', ['get', 'strands'], 24, '#10b981', '#a78bfa'],
              'line-width': ['match', ['get', 'strands'], 24, 3.2, 2.6],
              'line-dasharray': [2.5, 1.5],
              'line-opacity': 0.95,
            },
          })
          map.addLayer({
            id: 'fiber-routes-highlighted',
            type: 'line',
            source: 'fiber-routes',
            filter: ['==', ['get', 'highlighted'], 1],
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: {
              'line-color': '#f59e0b',
              'line-width': 7,
              'line-opacity': 0.95,
            },
          })
        }

        const overlayFeatures: Array<{
          type: 'Feature'
          properties: { kind: string }
          geometry:
            | { type: 'Polygon'; coordinates: [number, number][][] }
            | { type: 'LineString'; coordinates: [number, number][] }
        }> = []

        if (feasibility) {
          overlayFeatures.push({
            type: 'Feature',
            properties: { kind: 'radius' },
            geometry: {
              type: 'Polygon',
              coordinates: [
                createCirclePolygon(
                  feasibility.queriedLatitude,
                  feasibility.queriedLongitude,
                  feasibility.radiusMeters,
                ),
              ],
            },
          })

          if (feasibility.recommendedNap) {
            overlayFeatures.push({
              type: 'Feature',
              properties: { kind: 'drop' },
              geometry: {
                type: 'LineString',
                coordinates:
                  streetDropRoute && streetDropRoute.length >= 2
                    ? streetDropRoute
                    : [
                        [feasibility.queriedLongitude, feasibility.queriedLatitude],
                        [
                          feasibility.recommendedNap.longitude,
                          feasibility.recommendedNap.latitude,
                        ],
                      ],
              },
            })
          }
        }

        if (draftFiberPolyline.length >= 2) {
          overlayFeatures.push({
            type: 'Feature',
            properties: { kind: 'draft-fiber' },
            geometry: {
              type: 'LineString',
              coordinates: draftFiberPolyline,
            },
          })
        }

        const overlayGeoJson = {
          type: 'FeatureCollection' as const,
          features: overlayFeatures,
        }

        const overlaySource = map.getSource('feasibility-overlay') as
          | maplibregl.GeoJSONSource
          | undefined
        if (overlaySource) {
          overlaySource.setData(overlayGeoJson)
        } else {
          map.addSource('feasibility-overlay', { type: 'geojson', data: overlayGeoJson })
          map.addLayer({
            id: 'feasibility-fill',
            type: 'fill',
            source: 'feasibility-overlay',
            filter: ['==', ['get', 'kind'], 'radius'],
            paint: {
              'fill-color': '#0284c7',
              'fill-opacity': 0.14,
            },
          })
          map.addLayer({
            id: 'feasibility-outline',
            type: 'line',
            source: 'feasibility-overlay',
            filter: ['==', ['get', 'kind'], 'radius'],
            paint: {
              'line-color': '#0284c7',
              'line-width': 2,
              'line-dasharray': [4, 3],
            },
          })
          map.addLayer({
            id: 'feasibility-drop',
            type: 'line',
            source: 'feasibility-overlay',
            filter: ['==', ['get', 'kind'], 'drop'],
            paint: {
              'line-color': '#10b981',
              'line-width': 4,
              'line-dasharray': [2, 1.5],
            },
          })
          map.addLayer({
            id: 'draft-fiber-line',
            type: 'line',
            source: 'feasibility-overlay',
            filter: ['==', ['get', 'kind'], 'draft-fiber'],
            paint: {
              'line-color': '#f59e0b',
              'line-width': 4.5,
              'line-dasharray': [3, 2],
            },
          })
        }

        const filteredOnuFeatures =
          layers.onus && onusGeoJson
            ? onusGeoJson.features.filter(
                (f) => onuStatusFilter === 'All' || f.properties.mapState === onuStatusFilter,
              )
            : []

        const onusCollection = {
          type: 'FeatureCollection' as const,
          features: filteredOnuFeatures,
        }

        const onusSource = map.getSource('onus-source') as maplibregl.GeoJSONSource | undefined
        if (onusSource) {
          onusSource.setData(onusCollection)
          if (map.getLayer('onus-unclustered-point')) {
            map.setPaintProperty('onus-unclustered-point', 'circle-radius', [
              'case',
              ['==', ['get', 'id'], selectedOnuId ?? ''],
              9,
              6.5,
            ])
          }
        } else {
          map.addSource('onus-source', {
            type: 'geojson',
            data: onusCollection,
            cluster: true,
            clusterMaxZoom: 15,
            clusterRadius: 42,
          })

          map.addLayer({
            id: 'onus-clusters',
            type: 'circle',
            source: 'onus-source',
            filter: ['has', 'point_count'],
            paint: {
              'circle-color': [
                'step',
                ['get', 'point_count'],
                '#0e7490',
                10,
                '#0284c7',
                30,
                '#0f172a',
              ],
              'circle-radius': ['step', ['get', 'point_count'], 15, 10, 19, 30, 23],
              'circle-stroke-width': 2,
              'circle-stroke-color': '#ffffff',
            },
          })

          map.addLayer({
            id: 'onus-cluster-count',
            type: 'symbol',
            source: 'onus-source',
            filter: ['has', 'point_count'],
            layout: {
              'text-field': ['get', 'point_count_abbreviated'],
              'text-size': 11,
            },
            paint: {
              'text-color': '#ffffff',
            },
          })

          map.addLayer({
            id: 'onus-unclustered-point',
            type: 'circle',
            source: 'onus-source',
            filter: ['!', ['has', 'point_count']],
            paint: {
              'circle-color': [
                'match',
                ['get', 'mapState'],
                'Online',
                '#10b981',
                'Degraded',
                '#eab308',
                'Los',
                '#f43f5e',
                'PowerFail',
                '#f59e0b',
                '#64748b',
              ],
              'circle-radius': [
                'case',
                ['==', ['get', 'id'], selectedOnuId ?? ''],
                9,
                6.5,
              ],
              'circle-stroke-width': 2,
              'circle-stroke-color': theme === 'dark' ? '#08111b' : '#ffffff',
            },
          })
        }
      } catch {
      }
    },
    [
      draftFiberPolyline,
      feasibility,
      fiberRoutes,
      highlightedRouteIds,
      layers.fiberRoutes,
      layers.onus,
      onuStatusFilter,
      onusGeoJson,
      selectedOnuId,
      streetDropRoute,
      theme,
    ],
  )

  React.useEffect(() => {
    if (!containerRef.current || mapRef.current) {
      return
    }

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: getBaseStyleUrl(theme),
      center: [-77.0289, -12.1225],
      zoom: 15.2,
      attributionControl: { compact: true },
    })

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right')

    map.on('load', () => {
      setStyleRevision((r) => r + 1)
    })

    map.on('style.load', () => {
      setStyleRevision((r) => r + 1)
    })

    map.on('click', (event: maplibregl.MapMouseEvent) => {
      const interactiveLayers = ['onus-clusters', 'onus-unclustered-point'].filter((id) =>
        Boolean(map.getLayer(id)),
      )

      if (interactiveLayers.length > 0) {
        const hitFeatures = map.queryRenderedFeatures(event.point, {
          layers: interactiveLayers,
        })

        const clusterHit = hitFeatures.find((f) => f.layer.id === 'onus-clusters')
        if (clusterHit && clusterHit.geometry.type === 'Point') {
          const clusterCoords = clusterHit.geometry.coordinates
          const clusterId = Number(clusterHit.properties?.cluster_id)
          const source = map.getSource('onus-source') as maplibregl.GeoJSONSource | undefined
          if (source && !Number.isNaN(clusterId)) {
            void source.getClusterExpansionZoom(clusterId).then((zoom) => {
              map.easeTo({
                center: [clusterCoords[0], clusterCoords[1]],
                zoom: zoom + 0.5,
                duration: 400,
              })
            })
          }
          return
        }

        const onuHit = hitFeatures.find((f) => f.layer.id === 'onus-unclustered-point')
        if (onuHit) {
          const onuId = String(onuHit.properties?.id ?? '')
          const resolved = onusByIdRef.current.get(onuId)
          if (resolved) {
            onSelectOnuRef.current(resolved)
            return
          }
        }
      }

      if (mapToolRef.current === 'explore') {
        const fiberLayers = ['fiber-routes-troncal', 'fiber-routes-line', 'fiber-routes-casing'].filter(
          (id) => Boolean(map.getLayer(id)),
        )
        if (fiberLayers.length > 0) {
          const fiberHits = map.queryRenderedFeatures(event.point, { layers: fiberLayers })
          const routeHit = fiberHits[0]
          if (routeHit) {
            const routeId = String(routeHit.properties?.id ?? '')
            const resolvedRoute = routesByIdRef.current.get(routeId)
            if (resolvedRoute) {
              onSelectFiberRouteRef.current(resolvedRoute)
              return
            }
          }
        }
      }

      onMapClickRef.current(
        Number(event.lngLat.lat.toFixed(6)),
        Number(event.lngLat.lng.toFixed(6)),
      )
    })

    map.on('mousemove', (event: maplibregl.MapMouseEvent) => {
      const interactiveLayers = [
        'onus-clusters',
        'onus-unclustered-point',
        ...(mapToolRef.current === 'explore' ? ['fiber-routes-troncal', 'fiber-routes-line'] : []),
      ].filter((id) => Boolean(map.getLayer(id)))
      if (interactiveLayers.length === 0) {
        return
      }
      const hits = map.queryRenderedFeatures(event.point, { layers: interactiveLayers })
      map.getCanvas().style.cursor = hits.length > 0 ? 'pointer' : ''
    })

    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [])

  React.useEffect(() => {
    const map = mapRef.current
    if (!map || previousThemeRef.current === theme) {
      return
    }

    previousThemeRef.current = theme
    map.setStyle(getBaseStyleUrl(theme))
  }, [theme])

  React.useEffect(() => {
    const map = mapRef.current
    if (!map || styleRevision === 0) {
      return
    }

    syncVectorLayers(map)
  }, [styleRevision, syncVectorLayers])

  React.useEffect(() => {
    const map = mapRef.current
    if (!map || !focusCoordinate) {
      return
    }

    map.flyTo({
      center: [focusCoordinate.lng, focusCoordinate.lat],
      zoom: focusCoordinate.zoom ?? 16.4,
      duration: 650,
    })
  }, [focusCoordinate])

  React.useEffect(() => {
    const map = mapRef.current
    if (!map) {
      return
    }

    markersRef.current.forEach((m) => m.remove())
    markersRef.current = []

    olts.forEach((olt) => {
      if (olt.latitude === null || olt.longitude === null) {
        return
      }
      const nodeKey = `Olt:${olt.id}`
      const isSelectable = selectableNodeKeys ? selectableNodeKeys.has(nodeKey) : false
      const isDimmed = Boolean(selectableNodeKeys && !isSelectable)

      const el = document.createElement('button')
      el.type = 'button'
      el.style.cssText = `
        display:flex;align-items:center;gap:5px;padding:4px 9px;border-radius:8px;
        background:#1e1b4b;color:#e0e7ff;font-size:10px;font-weight:700;
        border:${isSelectable ? '2px solid #22d3ee' : '1.5px solid #818cf8'};
        box-shadow:${isSelectable ? '0 0 0 5px rgba(34,211,238,0.38)' : '0 6px 16px rgba(8,17,27,0.4)'};
        opacity:${isDimmed ? '0.4' : '1'};cursor:pointer;font-family:"Space Grotesk",sans-serif;white-space:nowrap;
      `
      el.textContent = `OLT · ${olt.name}`
      el.addEventListener('click', (event) => {
        event.stopPropagation()
        if (isSelectable) {
          onPickTopologyNode({
            nodeType: 'Olt',
            id: olt.id,
            name: olt.name,
            latitude: olt.latitude,
            longitude: olt.longitude,
          })
        }
      })

      const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([olt.longitude, olt.latitude])
        .addTo(map)
      markersRef.current.push(marker)
    })

    napBoxes.forEach((nap) => {
      if (nap.latitude === null || nap.longitude === null) {
        return
      }

      const isMufla = nap.enclosureType === 'Mufla' || nap.enclosureType === 'CajaEmpalme'
      const topologyType = isMufla ? 'Mufla' : 'NapBox'
      const nodeKey = `${topologyType}:${nap.id}`
      const isSelectable = selectableNodeKeys ? selectableNodeKeys.has(nodeKey) : false
      const isDimmed = Boolean(selectableNodeKeys && !isSelectable)

      const palette = getNapStateColors(nap.operationalState)
      const isSelected = nap.id === selectedNapId
      const isDraggable = isMovingSelectedNap && isSelected
      const el = document.createElement('button')
      el.type = 'button'
      el.style.cssText = `
        display:flex;align-items:center;gap:6px;padding:4px 8px 4px 7px;border-radius:${isMufla ? '4px' : '8px'};
        background:${palette.bg};color:${palette.text};font-size:11px;font-weight:600;
        border:${isSelectable ? '2px solid #22d3ee' : isDraggable ? '2px dashed #ffffff' : `1.5px solid ${isSelected ? '#ffffff' : palette.border}`};
        box-shadow:0 0 0 ${isSelectable ? '5px rgba(34,211,238,0.42)' : isSelected ? `5px ${palette.ring}` : `2px ${palette.ring}`}, 0 8px 18px rgba(8,17,27,0.34);
        opacity:${isDimmed ? '0.42' : '1'};
        cursor:${isDraggable ? 'grab' : 'pointer'};font-family:"Space Grotesk","Plus Jakarta Sans",sans-serif;white-space:nowrap;
        letter-spacing:-0.01em;
      `

      const statusDot = document.createElement('span')
      statusDot.style.cssText = `width:6px;height:6px;border-radius:9999px;background:${palette.dot};flex-shrink:0;`

      const nameSpan = document.createElement('span')
      nameSpan.textContent = isMufla ? `[M] ${nap.name}` : nap.name

      const capacitySpan = document.createElement('span')
      capacitySpan.textContent = `${nap.freePorts}/${nap.portCapacity}`
      capacitySpan.style.cssText =
        'font-family:"JetBrains Mono",monospace;font-size:10px;font-weight:600;padding:1px 5px;border-radius:5px;background:rgba(8,17,27,0.32);'

      el.appendChild(statusDot)
      el.appendChild(nameSpan)
      el.appendChild(capacitySpan)

      el.addEventListener('click', (event) => {
        event.stopPropagation()
        if (isSelectable) {
          onPickTopologyNode({
            nodeType: topologyType,
            id: nap.id,
            name: nap.name,
            latitude: nap.latitude,
            longitude: nap.longitude,
          })
          return
        }
        if (!isDraggable) {
          onSelectNap(nap)
        }
      })

      const marker = new maplibregl.Marker({
        element: el,
        anchor: 'center',
        draggable: isDraggable,
      })
        .setLngLat([nap.longitude, nap.latitude])
        .addTo(map)

      if (isDraggable) {
        marker.on('dragend', () => {
          const pos = marker.getLngLat()
          onMoveNapLocation(nap.id, Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)))
        })
      }

      markersRef.current.push(marker)
    })

    if (pendingNewNapCoordinate) {
      const pin = document.createElement('div')
      pin.style.cssText = `
        padding:4px 9px;border-radius:8px;background:#06b6d4;color:#04131c;
        border:2px dashed #ffffff;font-size:11px;font-weight:700;
        font-family:"Space Grotesk",sans-serif;box-shadow:0 0 0 6px rgba(6,182,212,0.32), 0 8px 18px rgba(8,17,27,0.36);
      `
      pin.textContent = 'Nueva NAP'
      const marker = new maplibregl.Marker({ element: pin, anchor: 'center' })
        .setLngLat([pendingNewNapCoordinate.lng, pendingNewNapCoordinate.lat])
        .addTo(map)
      markersRef.current.push(marker)
    }

    if (layers.cabinets) {
      cabinets.forEach((cabinet) => {
        if (cabinet.latitude === null || cabinet.longitude === null) {
          return
        }

        const nodeKey = `Cabinet:${cabinet.id}`
        const isSelectable = selectableNodeKeys ? selectableNodeKeys.has(nodeKey) : false
        const isDimmed = Boolean(selectableNodeKeys && !isSelectable)

        const el = document.createElement('button')
        el.type = 'button'
        el.style.cssText = `
          padding:3px 8px;border-radius:6px;background:#0b1826;color:#e2e8f0;
          border:${isSelectable ? '2px solid #22d3ee' : '1.5px solid #06b6d4'};font-size:10px;font-weight:600;
          box-shadow:${isSelectable ? '0 0 0 5px rgba(34,211,238,0.4)' : '0 6px 16px rgba(8,17,27,0.38)'};
          opacity:${isDimmed ? '0.42' : '1'};cursor:pointer;font-family:"JetBrains Mono",monospace;
        `
        el.textContent = cabinet.name
        el.addEventListener('click', (event) => {
          event.stopPropagation()
          if (isSelectable) {
            onPickTopologyNode({
              nodeType: 'Cabinet',
              id: cabinet.id,
              name: cabinet.name,
              latitude: cabinet.latitude,
              longitude: cabinet.longitude,
            })
            return
          }
          onSelectCabinet(cabinet)
        })

        const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
          .setLngLat([cabinet.longitude, cabinet.latitude])
          .addTo(map)
        markersRef.current.push(marker)
      })
    }

    if (layers.reserves) {
      cableReserves.forEach((reserve) => {
        const el = document.createElement('div')
        el.style.cssText = `
          padding:2px 7px;border-radius:6px;background:#0e7490;color:#ecfeff;
          border:1px solid rgba(255,255,255,0.65);font-size:10px;font-weight:600;
          box-shadow:0 4px 12px rgba(8,17,27,0.28);font-family:"JetBrains Mono",monospace;
        `
        el.textContent = `${reserve.label} (${reserve.lengthMeters}m)`

        const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
          .setLngLat([reserve.longitude, reserve.latitude])
          .addTo(map)
        markersRef.current.push(marker)
      })
    }

    draftFiberWaypoints.forEach(([lng, lat], index) => {
      const dot = document.createElement('div')
      dot.style.cssText = `
        display:flex;align-items:center;justify-content:center;
        width:20px;height:20px;border-radius:9999px;background:#f59e0b;color:#0f172a;
        border:2px solid #ffffff;font-size:10px;font-weight:700;
        font-family:"JetBrains Mono",monospace;box-shadow:0 2px 8px rgba(15,23,42,0.35);
      `
      dot.textContent = String(index + 1)

      const marker = new maplibregl.Marker({ element: dot, anchor: 'center' })
        .setLngLat([lng, lat])
        .addTo(map)
      markersRef.current.push(marker)
    })

    if (feasibility) {
      const pin = document.createElement('div')
      pin.style.cssText = `
        width:18px;height:18px;border-radius:9999px;background:#0284c7;
        border:3px solid #ffffff;box-shadow:0 0 0 6px rgba(2,132,199,0.28);
      `
      const marker = new maplibregl.Marker({ element: pin, anchor: 'center' })
        .setLngLat([feasibility.queriedLongitude, feasibility.queriedLatitude])
        .addTo(map)
      markersRef.current.push(marker)
    }
  }, [
    cabinets,
    cableReserves,
    draftFiberWaypoints,
    feasibility,
    isMovingSelectedNap,
    layers.cabinets,
    layers.reserves,
    napBoxes,
    olts,
    onMoveNapLocation,
    onPickTopologyNode,
    onSelectCabinet,
    onSelectNap,
    pendingNewNapCoordinate,
    selectableNodeKeys,
    selectedNapId,
  ])

  return (
    <div className="relative h-full w-full">
      <div
        ref={containerRef}
        className={
          mapTool !== 'explore'
            ? 'h-full w-full cursor-crosshair'
            : 'h-full w-full'
        }
      />
    </div>
  )
}
