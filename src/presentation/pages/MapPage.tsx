import * as React from 'react'
import {
  Box,
  ChevronDown,
  Compass,
  Cpu,
  GitBranch,
  Layers,
  MousePointer2,
  Package,
  PackagePlus,
  PlusSquare,
  Route,
  Search,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import type { FtthUseCases } from '@/core/application/outside-plant/ftthUseCases'
import type {
  CabinetSummary,
  CoverageQueryLog,
  CreateNapBoxPayload,
  FeasibilityResult,
  FiberRoute,
  FiberRouteStrands,
  FieldPhoto,
  FieldPhotoCategory,
  NapPortDiagram,
  NapSummary,
  NapTechnicalSheet,
  OnuGeoJsonCollection,
  OnuGeoJsonProperties,
  OnuMapState,
  OnuSignalHistory,
  OutsidePlantMap,
  TenantConfig,
  TopologyNodeOption,
  TopologyNodeType,
  TopologyTraceResult,
  UpdateFiberRouteTopologyPayload,
  UpdateFiberStrandPayload,
  UpdateNapBoxPayload,
  UpdateNapTechnicalSheetPayload,
} from '@/core/domain/outside-plant/models'
import {
  calculateStreetDropRoute,
  snapWaypointsToStreets,
} from '@/infrastructure/geo/osrmRoutingClient'
import { Badge } from '@/presentation/design-system/components/badge'
import { Button } from '@/presentation/design-system/components/button'
import { Input } from '@/presentation/design-system/components/input'
import { PanelHeader } from '@/presentation/design-system/components/panel-header'
import { Switch } from '@/presentation/design-system/components/switch'
import { useTheme } from '@/presentation/design-system/theme/ThemeProvider'
import { FeasibilityPanel } from '@/presentation/features/feasibility/FeasibilityPanel'
import {
  FieldModePanel,
  type FiberDraftSubmission,
  type FieldSubMode,
} from '@/presentation/features/field-mode/FieldModePanel'
import { NapDiagramPanel } from '@/presentation/features/nap-diagram/NapDiagramPanel'
import { OnuDetailPanel } from '@/presentation/features/optical-network/OnuDetailPanel'
import { CreateNapPanel } from '@/presentation/features/outside-plant/CreateNapPanel'
import { FiberRouteStrandsPanel } from '@/presentation/features/outside-plant/FiberRouteStrandsPanel'
import {
  FtthMapCanvas,
  type MapToolMode,
  type VisibleMapLayers,
} from '@/presentation/features/outside-plant/FtthMapCanvas'
import type { TicketDraftContext } from '@/presentation/features/tickets/TicketsPanel'

type MapDrawerView = 'inspector' | 'create-nap' | 'fiber-strands' | 'coverage' | 'field'

interface MapPageProps {
  useCases: FtthUseCases
  mapData: OutsidePlantMap | null
  onusGeoJson: OnuGeoJsonCollection | null
  uncoveredDemand: CoverageQueryLog[]
  tenantConfig: TenantConfig | null
  deepLinkSearch: string
  onRefreshMapData: () => Promise<void>
  onRefreshOnusGeoJson: (updated: OnuGeoJsonCollection) => void
  onRefreshUncoveredDemand: (updated: CoverageQueryLog[]) => void
  onCreateTicketWithContext: (draft: TicketDraftContext) => void
}

export function MapPage({
  useCases,
  mapData,
  onusGeoJson,
  uncoveredDemand,
  tenantConfig,
  deepLinkSearch,
  onRefreshMapData,
  onRefreshOnusGeoJson,
  onRefreshUncoveredDemand,
  onCreateTicketWithContext,
}: MapPageProps) {
  const { theme } = useTheme()

  const [drawerView, setDrawerView] = React.useState<MapDrawerView>('inspector')
  const [mapTool, setMapTool] = React.useState<MapToolMode>('explore')
  const [fieldSubMode, setFieldSubMode] = React.useState<FieldSubMode>('reserve')
  const [isDrawerOpen, setIsDrawerOpen] = React.useState(false)

  const [searchQuery, setSearchQuery] = React.useState('')
  const [isLayersMenuOpen, setIsLayersMenuOpen] = React.useState(false)
  const [onuStatusFilter, setOnuStatusFilter] = React.useState<OnuMapState | 'All'>('All')
  const [layers, setLayers] = React.useState<VisibleMapLayers>({
    fiberRoutes: true,
    cabinets: true,
    reserves: true,
    onus: true,
  })

  const [selectedNapId, setSelectedNapId] = React.useState<string | null>(null)
  const [napDiagram, setNapDiagram] = React.useState<NapPortDiagram | null>(null)
  const [napTechnicalSheet, setNapTechnicalSheet] = React.useState<NapTechnicalSheet | null>(null)
  const [napPhotos, setNapPhotos] = React.useState<FieldPhoto[]>([])
  const [isSavingSheet, setIsSavingSheet] = React.useState(false)
  const [isUploadingPhoto, setIsUploadingPhoto] = React.useState(false)

  const [selectedFiberRoute, setSelectedFiberRoute] = React.useState<FiberRoute | null>(null)
  const [selectedFiberStrands, setSelectedFiberStrands] = React.useState<FiberRouteStrands | null>(
    null,
  )
  const [isLoadingFiberStrands, setIsLoadingFiberStrands] = React.useState(false)
  const [isSavingFiberStrands, setIsSavingFiberStrands] = React.useState(false)

  const [selectedCabinet, setSelectedCabinet] = React.useState<CabinetSummary | null>(null)
  const [traceResult, setTraceResult] = React.useState<TopologyTraceResult | null>(null)
  const [isLoadingTrace, setIsLoadingTrace] = React.useState(false)

  const [selectedOnu, setSelectedOnu] = React.useState<OnuGeoJsonProperties | null>(null)
  const [onuHistory, setOnuHistory] = React.useState<OnuSignalHistory | null>(null)
  const [isLoadingOnuHistory, setIsLoadingOnuHistory] = React.useState(false)
  const [isLoadingDiagram, setIsLoadingDiagram] = React.useState(false)
  const [refreshingOnuId, setRefreshingOnuId] = React.useState<string | null>(null)

  const [pendingNewNapCoordinate, setPendingNewNapCoordinate] = React.useState<{
    lat: number
    lng: number
  } | null>(null)
  const [isSavingNap, setIsSavingNap] = React.useState(false)

  const [coordLat, setCoordLat] = React.useState('-12.1225')
  const [coordLng, setCoordLng] = React.useState('-77.0289')
  const [radiusMeters, setRadiusMeters] = React.useState(200)
  const [feasibility, setFeasibility] = React.useState<FeasibilityResult | null>(null)
  const [streetDropRoute, setStreetDropRoute] = React.useState<[number, number][] | null>(null)
  const [realDropDistance, setRealDropDistance] = React.useState<number | null>(null)
  const [isRealStreetRoute, setIsRealStreetRoute] = React.useState(false)
  const [isCheckingFeasibility, setIsCheckingFeasibility] = React.useState(false)

  const [fiberRouteType, setFiberRouteType] = React.useState<'Troncal' | 'Distribucion'>(
    'Distribucion',
  )
  const [fiberStrandCount, setFiberStrandCount] = React.useState(12)
  const [draftOriginNode, setDraftOriginNode] = React.useState<TopologyNodeOption | null>(null)
  const [draftTargetNode, setDraftTargetNode] = React.useState<TopologyNodeOption | null>(null)
  const [draftFiberPoints, setDraftFiberPoints] = React.useState<[number, number][]>([])
  const [draftFiberPolyline, setDraftFiberPolyline] = React.useState<[number, number][]>([])
  const [snapToStreets, setSnapToStreets] = React.useState(true)
  const [fiberDistanceMeters, setFiberDistanceMeters] = React.useState(0)
  const [isSnappingRoute, setIsSnappingRoute] = React.useState(false)
  const [isSavingField, setIsSavingField] = React.useState(false)

  const [focusCoordinate, setFocusCoordinate] = React.useState<{
    lat: number
    lng: number
    zoom?: number
  } | null>(null)

  const lastHandledDeepLinkRef = React.useRef<string>('')

  const allTopologyNodes = React.useMemo<TopologyNodeOption[]>(() => {
    if (!mapData) {
      return []
    }
    const list: TopologyNodeOption[] = []
    for (const o of mapData.olts ?? []) {
      list.push({
        nodeType: 'Olt',
        id: o.id,
        name: o.name,
        latitude: o.latitude,
        longitude: o.longitude,
      })
    }
    for (const c of mapData.cabinets) {
      list.push({
        nodeType: 'Cabinet',
        id: c.id,
        name: c.name,
        latitude: c.latitude,
        longitude: c.longitude,
      })
    }
    for (const n of mapData.napBoxes) {
      const isMufla = n.enclosureType === 'Mufla' || n.enclosureType === 'CajaEmpalme'
      list.push({
        nodeType: isMufla ? 'Mufla' : 'NapBox',
        id: n.id,
        name: n.name,
        latitude: n.latitude,
        longitude: n.longitude,
      })
    }
    return list
  }, [mapData])

  const validOriginNodes = React.useMemo(
    () =>
      allTopologyNodes.filter((n) =>
        fiberRouteType === 'Troncal' ? n.nodeType !== 'NapBox' : n.nodeType !== 'Olt',
      ),
    [allTopologyNodes, fiberRouteType],
  )

  const validTargetNodes = React.useMemo(
    () =>
      allTopologyNodes.filter((n) => {
        if (
          draftOriginNode &&
          n.id === draftOriginNode.id &&
          n.nodeType === draftOriginNode.nodeType
        ) {
          return false
        }
        return fiberRouteType === 'Troncal'
          ? n.nodeType === 'Cabinet' || n.nodeType === 'Mufla'
          : n.nodeType === 'NapBox' || n.nodeType === 'Mufla'
      }),
    [allTopologyNodes, draftOriginNode, fiberRouteType],
  )

  const selectableNodeKeys = React.useMemo(() => {
    if (mapTool !== 'fiber') {
      return null
    }
    if (!draftOriginNode) {
      return new Set(validOriginNodes.map((n) => `${n.nodeType}:${n.id}`))
    }
    if (!draftTargetNode) {
      return new Set(validTargetNodes.map((n) => `${n.nodeType}:${n.id}`))
    }
    return null
  }, [draftOriginNode, draftTargetNode, mapTool, validOriginNodes, validTargetNodes])

  const combinedFiberWaypoints = React.useMemo(() => {
    const points: [number, number][] = []
    if (draftOriginNode && draftOriginNode.latitude !== null && draftOriginNode.longitude !== null) {
      points.push([draftOriginNode.longitude, draftOriginNode.latitude])
    }
    points.push(...draftFiberPoints)
    if (draftTargetNode && draftTargetNode.latitude !== null && draftTargetNode.longitude !== null) {
      points.push([draftTargetNode.longitude, draftTargetNode.latitude])
    }
    return points
  }, [draftFiberPoints, draftOriginNode, draftTargetNode])

  React.useEffect(() => {
    let active = true
    if (combinedFiberWaypoints.length < 2) {
      setDraftFiberPolyline(combinedFiberWaypoints)
      setFiberDistanceMeters(0)
      return
    }

    if (!snapToStreets) {
      setDraftFiberPolyline(combinedFiberWaypoints)
      void snapWaypointsToStreets(combinedFiberWaypoints).then((res) => {
        if (active) {
          setFiberDistanceMeters(res.distanceMeters)
        }
      })
      return
    }

    setIsSnappingRoute(true)
    void snapWaypointsToStreets(combinedFiberWaypoints)
      .then((res) => {
        if (active) {
          setDraftFiberPolyline(res.coordinates)
          setFiberDistanceMeters(res.distanceMeters)
        }
      })
      .finally(() => {
        if (active) {
          setIsSnappingRoute(false)
        }
      })

    return () => {
      active = false
    }
  }, [combinedFiberWaypoints, snapToStreets])

  const openNapDiagram = React.useCallback(
    async (napId: string) => {
      try {
        setIsLoadingDiagram(true)
        setMapTool('explore')
        setPendingNewNapCoordinate(null)
        setSelectedOnu(null)
        setSelectedCabinet(null)
        setSelectedFiberRoute(null)
        setOnuHistory(null)
        setSelectedNapId(napId)
        setDrawerView('inspector')
        setIsDrawerOpen(true)
        const [diagram, sheet, photos] = await Promise.all([
          useCases.getNapDiagram(napId),
          useCases.getNapTechnicalSheet(napId),
          useCases.listNapPhotos(napId),
        ])
        setNapDiagram(diagram)
        setNapTechnicalSheet(sheet)
        setNapPhotos(photos)
        if (diagram.latitude !== null && diagram.longitude !== null) {
          setFocusCoordinate({ lat: diagram.latitude, lng: diagram.longitude, zoom: 16.6 })
        }
      } catch {
        toast.error('Error al cargar el diagrama de puertos de la NAP.')
      } finally {
        setIsLoadingDiagram(false)
      }
    },
    [useCases],
  )

  const handleSelectOnu = React.useCallback(
    async (onu: OnuGeoJsonProperties) => {
      setMapTool('explore')
      setSelectedNapId(null)
      setNapDiagram(null)
      setSelectedCabinet(null)
      setSelectedFiberRoute(null)
      setSelectedOnu(onu)
      setDrawerView('inspector')
      setIsDrawerOpen(true)
      setOnuHistory(null)
      try {
        setIsLoadingOnuHistory(true)
        const history = await useCases.getOnuSignalHistory(onu.id, 7)
        setOnuHistory(history)
      } catch {
        setOnuHistory(null)
      } finally {
        setIsLoadingOnuHistory(false)
      }
    },
    [useCases],
  )

  React.useEffect(() => {
    if (!deepLinkSearch || !mapData) {
      return
    }
    const key = `${deepLinkSearch}|${onusGeoJson?.features.length ?? 0}`
    if (lastHandledDeepLinkRef.current === key) {
      return
    }

    const params = new URLSearchParams(deepLinkSearch)
    const napParam = params.get('nap')
    const onuParam = params.get('onu')
    const latParam = params.get('lat')
    const lngParam = params.get('lng')

    if (napParam) {
      lastHandledDeepLinkRef.current = key
      void openNapDiagram(napParam)
      return
    }

    if (onuParam && onusGeoJson) {
      const feature = onusGeoJson.features.find(
        (f) => f.properties.id === onuParam || f.properties.externalId === onuParam,
      )
      if (feature) {
        lastHandledDeepLinkRef.current = key
        setLayers((prev) => ({ ...prev, onus: true }))
        setFocusCoordinate({
          lat: feature.geometry.coordinates[1],
          lng: feature.geometry.coordinates[0],
          zoom: 17.2,
        })
        void handleSelectOnu(feature.properties)
        return
      }
    }

    if (latParam && lngParam) {
      const lat = Number(latParam)
      const lng = Number(lngParam)
      if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
        lastHandledDeepLinkRef.current = key
        setCoordLat(String(lat))
        setCoordLng(String(lng))
        setFocusCoordinate({ lat, lng, zoom: 16.8 })
      }
    }
  }, [deepLinkSearch, handleSelectOnu, mapData, onusGeoJson, openNapDiagram])

  const cancelActiveTool = React.useCallback(() => {
    setMapTool('explore')
    setPendingNewNapCoordinate(null)
    setDraftOriginNode(null)
    setDraftTargetNode(null)
    setDraftFiberPoints([])
    setDraftFiberPolyline([])
    setFeasibility(null)
    setStreetDropRoute(null)
    setRealDropDistance(null)
    if (drawerView === 'create-nap' || drawerView === 'field' || drawerView === 'coverage') {
      setDrawerView('inspector')
      setIsDrawerOpen(Boolean(napDiagram || selectedOnu || selectedCabinet))
    }
  }, [drawerView, napDiagram, selectedCabinet, selectedOnu])

  const activateTool = React.useCallback((tool: MapToolMode) => {
    setMapTool(tool)
    setPendingNewNapCoordinate(null)
    if (tool !== 'fiber') {
      setDraftOriginNode(null)
      setDraftTargetNode(null)
      setDraftFiberPoints([])
      setDraftFiberPolyline([])
    }
    if (tool !== 'coverage') {
      setFeasibility(null)
      setStreetDropRoute(null)
      setRealDropDistance(null)
    }

    if (tool === 'explore') {
      setDrawerView('inspector')
      return
    }
    if (tool === 'create-nap') {
      setSelectedOnu(null)
      setDrawerView('create-nap')
      setIsDrawerOpen(true)
      return
    }
    if (tool === 'fiber') {
      setFieldSubMode('fiber')
      setDrawerView('field')
      setIsDrawerOpen(true)
      return
    }
    if (tool === 'reserve') {
      setFieldSubMode('reserve')
      setDrawerView('field')
      setIsDrawerOpen(true)
      return
    }
    if (tool === 'coverage') {
      setDrawerView('coverage')
      setIsDrawerOpen(true)
    }
  }, [])

  const handleSelectNap = React.useCallback(
    (nap: NapSummary) => {
      void openNapDiagram(nap.id)
    },
    [openNapDiagram],
  )

  const handleSelectCabinet = React.useCallback((cabinet: CabinetSummary) => {
    setMapTool('explore')
    setSelectedNapId(null)
    setNapDiagram(null)
    setSelectedOnu(null)
    setSelectedFiberRoute(null)
    setSelectedCabinet(cabinet)
    setDrawerView('inspector')
    setIsDrawerOpen(true)
    if (cabinet.latitude !== null && cabinet.longitude !== null) {
      setFocusCoordinate({ lat: cabinet.latitude, lng: cabinet.longitude, zoom: 16.4 })
    }
  }, [])

  const handlePickTopologyNode = React.useCallback(
    (node: TopologyNodeOption) => {
      if (mapTool !== 'fiber') {
        return
      }
      if (!draftOriginNode) {
        setDraftOriginNode(node)
        toast.success(`Origen seleccionado: ${node.name}. Ahora marca postes o elige el destino.`)
        return
      }
      if (!draftTargetNode) {
        setDraftTargetNode(node)
        toast.success(`Destino seleccionado: ${node.name}. Ya puedes guardar el tramo.`)
      }
    },
    [draftOriginNode, draftTargetNode, mapTool],
  )

  const handleTraceUpstream = React.useCallback(
    async (nodeType: TopologyNodeType, nodeId: string) => {
      try {
        setIsLoadingTrace(true)
        const result = await useCases.traceNodeUpstream(nodeType, nodeId)
        setTraceResult(result)
        if (result.highlightedRouteIds.length === 0) {
          toast.info('Este nodo no tiene cables de entrada vinculados todavía.')
        } else {
          toast.success(
            `Ruta aguas arriba trazada (${result.upstreamChain.length} nodos en cadena).`,
          )
        }
      } catch {
        toast.error('No se pudo rastrear la ruta aguas arriba.')
      } finally {
        setIsLoadingTrace(false)
      }
    },
    [useCases],
  )

  const handleSelectFiberRoute = React.useCallback(
    async (route: FiberRoute) => {
      setMapTool('explore')
      setSelectedNapId(null)
      setSelectedOnu(null)
      setSelectedCabinet(null)
      setSelectedFiberRoute(route)
      setDrawerView('fiber-strands')
      setIsDrawerOpen(true)
      setSelectedFiberStrands(null)
      try {
        setIsLoadingFiberStrands(true)
        const data = await useCases.getFiberRouteStrands(route.id)
        setSelectedFiberStrands(data)
      } catch {
        toast.error('No se pudieron cargar los hilos de esta ruta de fibra.')
      } finally {
        setIsLoadingFiberStrands(false)
      }
    },
    [useCases],
  )

  const handleSaveFiberRouteTopology = async (
    routeId: string,
    payload: UpdateFiberRouteTopologyPayload,
  ) => {
    try {
      setIsSavingFiberStrands(true)
      const updated = await useCases.updateFiberRouteTopology(routeId, payload)
      setSelectedFiberRoute(updated)
      await onRefreshMapData()
      toast.success(`Vínculo topológico de ${updated.name} guardado.`)
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : 'No se pudo actualizar el vínculo topológico.',
      )
    } finally {
      setIsSavingFiberStrands(false)
    }
  }

  const handleSaveFiberStrands = async (updates: UpdateFiberStrandPayload[]) => {
    if (!selectedFiberStrands) {
      return
    }
    try {
      setIsSavingFiberStrands(true)
      const updated = await useCases.updateFiberRouteStrands(
        selectedFiberStrands.routeId,
        updates,
      )
      setSelectedFiberStrands(updated)
      toast.success('Hilos de la ruta actualizados.')
    } catch {
      toast.error('No se pudieron actualizar los hilos de la ruta.')
    } finally {
      setIsSavingFiberStrands(false)
    }
  }

  const handleSaveTechnicalSheet = async (payload: UpdateNapTechnicalSheetPayload) => {
    if (!napDiagram) {
      return
    }
    try {
      setIsSavingSheet(true)
      const updated = await useCases.updateNapTechnicalSheet(napDiagram.napId, payload)
      setNapTechnicalSheet(updated)
      toast.success(`Ficha técnica de ${napDiagram.name} guardada.`)
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : 'No se pudo guardar la ficha técnica.',
      )
    } finally {
      setIsSavingSheet(false)
    }
  }

  const handleUploadNapPhoto = async (
    file: File,
    category: FieldPhotoCategory,
    note: string | null,
  ) => {
    if (!napDiagram) {
      return
    }
    try {
      setIsUploadingPhoto(true)
      const uploaded = await useCases.uploadNapPhoto(napDiagram.napId, file, category, note)
      setNapPhotos((prev) => [uploaded, ...prev])
      toast.success('Foto guardada en el servidor.')
    } catch (error) {
      toast.error(
        error instanceof Error && error.message ? error.message : 'No se pudo subir la foto.',
      )
    } finally {
      setIsUploadingPhoto(false)
    }
  }

  const handleDeleteNapPhoto = async (photoId: string) => {
    try {
      await useCases.deleteFieldPhoto(photoId)
      setNapPhotos((prev) => prev.filter((p) => p.id !== photoId))
      toast.success('Foto eliminada.')
    } catch {
      toast.error('No se pudo eliminar la foto.')
    }
  }

  const fetchPhotoBlobUrl = React.useCallback(
    (photoId: string) => useCases.fetchPhotoBlobUrl(photoId),
    [useCases],
  )

  const runFeasibilityCheck = React.useCallback(
    async (lat: number, lng: number, radius: number) => {
      try {
        setIsCheckingFeasibility(true)
        const result = await useCases.checkFeasibility(lat, lng, radius)
        setFeasibility(result)
        setFocusCoordinate({ lat, lng, zoom: 16.1 })

        if (result.hasCoverage && result.recommendedNap) {
          const streetRoute = await calculateStreetDropRoute(
            lat,
            lng,
            result.recommendedNap.latitude,
            result.recommendedNap.longitude,
            result.recommendedNap.estimatedDropCableMeters,
          )
          setStreetDropRoute(streetRoute.coordinates)
          setRealDropDistance(streetRoute.distanceMeters)
          setIsRealStreetRoute(streetRoute.isRealStreetRoute)
          toast.success(
            `Cobertura disponible en ${result.recommendedNap.name} (${streetRoute.distanceMeters} m drop).`,
          )
        } else {
          setStreetDropRoute(null)
          setRealDropDistance(null)
          setIsRealStreetRoute(false)
          toast.warning('Sin puertos libres dentro del radio seleccionado.')
          const updatedDemand = await useCases.listUncoveredDemand(30).catch(() => null)
          if (updatedDemand) {
            onRefreshUncoveredDemand(updatedDemand)
          }
        }
      } catch {
        toast.error('No se pudo calcular la cobertura.')
      } finally {
        setIsCheckingFeasibility(false)
      }
    },
    [onRefreshUncoveredDemand, useCases],
  )

  const handleMoveNapLocation = React.useCallback(
    async (napId: string, lat: number, lng: number) => {
      try {
        setIsLoadingDiagram(true)
        const updated = await useCases.updateNapLocation(napId, lat, lng)
        setNapDiagram(updated)
        setMapTool('explore')
        await onRefreshMapData()
        toast.success(`Ubicación de ${updated.name} actualizada.`)
      } catch (error) {
        toast.error(
          error instanceof Error && error.message
            ? error.message
            : 'No se pudo mover la caja NAP.',
        )
      } finally {
        setIsLoadingDiagram(false)
      }
    },
    [onRefreshMapData, useCases],
  )

  const handleMapClick = React.useCallback(
    (lat: number, lng: number) => {
      setCoordLat(String(lat))
      setCoordLng(String(lng))

      if (mapTool === 'create-nap') {
        setPendingNewNapCoordinate({ lat, lng })
        setDrawerView('create-nap')
        setIsDrawerOpen(true)
        toast.info(`Punto marcado para nueva NAP (${lat}, ${lng}).`)
        return
      }

      if (mapTool === 'move-nap' && selectedNapId) {
        void handleMoveNapLocation(selectedNapId, lat, lng)
        return
      }

      if (mapTool === 'coverage') {
        setDrawerView('coverage')
        setIsDrawerOpen(true)
        void runFeasibilityCheck(lat, lng, radiusMeters)
        return
      }

      if (mapTool === 'fiber') {
        setFieldSubMode('fiber')
        setDrawerView('field')
        setIsDrawerOpen(true)
        setDraftFiberPoints((prev) => [...prev, [lng, lat]])
        return
      }

      if (mapTool === 'reserve') {
        setFieldSubMode('reserve')
        setDrawerView('field')
        setIsDrawerOpen(true)
        toast.info(`Coordenadas capturadas: ${lat}, ${lng}`)
      }
    },
    [handleMoveNapLocation, mapTool, radiusMeters, runFeasibilityCheck, selectedNapId],
  )

  const handleCreateNap = async (payload: CreateNapBoxPayload) => {
    try {
      setIsSavingNap(true)
      const created = await useCases.createNapBox(payload)
      setPendingNewNapCoordinate(null)
      setMapTool('explore')
      setSelectedNapId(created.napId)
      setNapDiagram(created)
      setDrawerView('inspector')
      setIsDrawerOpen(true)
      await onRefreshMapData()
      toast.success(`Caja ${created.name} creada en el mapa.`)
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : 'No se pudo crear la caja NAP.',
      )
    } finally {
      setIsSavingNap(false)
    }
  }

  const handleUpdateNapDetails = async (payload: UpdateNapBoxPayload) => {
    if (!napDiagram) {
      return
    }
    try {
      setIsLoadingDiagram(true)
      const updated = await useCases.updateNapBox(napDiagram.napId, payload)
      setNapDiagram(updated)
      await onRefreshMapData()
      toast.success(`Datos de ${updated.name} actualizados.`)
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : 'No se pudo actualizar la caja NAP.',
      )
    } finally {
      setIsLoadingDiagram(false)
    }
  }

  const handleDeleteNap = async () => {
    if (!napDiagram) {
      return
    }
    try {
      setIsLoadingDiagram(true)
      const deletedName = napDiagram.name
      await useCases.deleteNapBox(napDiagram.napId)
      setSelectedNapId(null)
      setNapDiagram(null)
      setMapTool('explore')
      setIsDrawerOpen(false)
      await onRefreshMapData()
      toast.success(`Caja ${deletedName} eliminada.`)
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : 'No se pudo eliminar la caja NAP.',
      )
    } finally {
      setIsLoadingDiagram(false)
    }
  }

  const handleChangeNapCapacity = async (capacity: number) => {
    if (!napDiagram) {
      return
    }
    try {
      setIsLoadingDiagram(true)
      const updated = await useCases.updateNapCapacity(
        napDiagram.napId,
        capacity,
        napDiagram.fieldNote,
      )
      setNapDiagram(updated)
      await onRefreshMapData()
      toast.success(`Capacidad de ${updated.name} actualizada a ${capacity} puertos.`)
    } catch {
      toast.error('No se pudo actualizar la capacidad de la caja NAP.')
    } finally {
      setIsLoadingDiagram(false)
    }
  }

  const handleRefreshOnuSignal = async (onuExternalId: string) => {
    try {
      setRefreshingOnuId(onuExternalId)
      const reading = await useCases.refreshOnuSignal(onuExternalId)
      const updatedOnus = await useCases.loadOnusGeoJson()
      onRefreshOnusGeoJson(updatedOnus)

      if (napDiagram) {
        const updated = await useCases.getNapDiagram(napDiagram.napId)
        setNapDiagram(updated)
      }

      if (selectedOnu && selectedOnu.externalId === onuExternalId) {
        const refreshedFeature = updatedOnus.features.find(
          (f) => f.properties.externalId === onuExternalId,
        )
        if (refreshedFeature) {
          setSelectedOnu(refreshedFeature.properties)
        }
        const history = await useCases.getOnuSignalHistory(selectedOnu.id, 7)
        setOnuHistory(history)
      }

      toast.success(
        `Señal en vivo: ${reading.signal1310Dbm?.toFixed(2) ?? '-'} dBm (${reading.status}).`,
      )
    } catch {
      toast.error('No se pudo consultar la señal en vivo de la ONU.')
    } finally {
      setRefreshingOnuId(null)
    }
  }

  const handleSimulateOutage = async (cause: number) => {
    if (!napDiagram) {
      return
    }
    try {
      await useCases.simulateNapOutage(napDiagram.napId, cause)
      await onRefreshMapData()
      const updated = await useCases.getNapDiagram(napDiagram.napId)
      setNapDiagram(updated)
      if (cause === 1) {
        toast.error(`Corte de fibra (LOS) detectado en ${napDiagram.name}.`)
      } else if (cause === 2) {
        toast.warning(`Corte eléctrico (Power fail) en ${napDiagram.name}.`)
      } else {
        toast.success(`Servicio restaurado en ${napDiagram.name}.`)
      }
    } catch {
      toast.error('Error al simular incidente en la caja NAP.')
    }
  }

  const handleRegisterReserve = async (label: string, meters: number, note: string) => {
    const lat = Number(coordLat)
    const lng = Number(coordLng)
    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      toast.error('Ingresa coordenadas válidas antes de registrar la reserva.')
      return
    }
    try {
      setIsSavingField(true)
      await useCases.registerFieldReserve(label, meters, lat, lng, note || null)
      await onRefreshMapData()
      setFocusCoordinate({ lat, lng, zoom: 16.5 })
      setMapTool('explore')
      toast.success(`Reserva ${label} (${meters}m) registrada en el mapa.`)
    } catch {
      toast.error('No se pudo guardar la reserva de cable.')
    } finally {
      setIsSavingField(false)
    }
  }

  const handleSaveFiberRoute = async (submission: FiberDraftSubmission) => {
    const finalCoords =
      draftFiberPolyline.length >= 2 ? draftFiberPolyline : combinedFiberWaypoints
    try {
      setIsSavingField(true)
      await useCases.traceFiberRoute({
        name: submission.name,
        strandCount: submission.strandCount,
        routeType: submission.routeType,
        originNodeType: submission.originNode.nodeType,
        originNodeId: submission.originNode.id,
        targetNodeType: submission.targetNode.nodeType,
        targetNodeId: submission.targetNode.id,
        usedStrandCount: null,
        parentCableReference: submission.parentCableReference,
        coordinates: finalCoords,
      })
      setDraftOriginNode(null)
      setDraftTargetNode(null)
      setDraftFiberPoints([])
      setDraftFiberPolyline([])
      setFiberDistanceMeters(0)
      setMapTool('explore')
      await onRefreshMapData()
      toast.success(
        `Ruta ${submission.name} (${submission.strandCount}H, ${fiberDistanceMeters} m) guardada.`,
      )
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : 'No se pudo guardar la ruta de fibra.',
      )
    } finally {
      setIsSavingField(false)
    }
  }

  const handleUseCurrentGps = () => {
    if (!navigator.geolocation) {
      toast.error('Este navegador no soporta geolocalización.')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(6))
        const lng = Number(position.coords.longitude.toFixed(6))
        setCoordLat(String(lat))
        setCoordLng(String(lng))
        if (mapTool === 'create-nap') {
          setPendingNewNapCoordinate({ lat, lng })
        }
        setFocusCoordinate({ lat, lng, zoom: 16.8 })
        toast.success('Ubicación GPS capturada.')
      },
      () => {
        toast.error('No se pudo obtener el permiso de ubicación GPS.')
      },
    )
  }

  const filteredNaps = React.useMemo(() => {
    if (!mapData) {
      return []
    }
    const query = searchQuery.trim().toLowerCase()
    if (!query) {
      return mapData.napBoxes
    }
    return mapData.napBoxes.filter(
      (n) =>
        n.name.toLowerCase().includes(query) ||
        n.zoneName.toLowerCase().includes(query) ||
        (n.externalId?.toLowerCase().includes(query) ?? false),
    )
  }, [mapData, searchQuery])

  const kpiCounts = React.useMemo(() => {
    const features = onusGeoJson?.features ?? []
    let online = 0
    let degraded = 0
    let los = 0
    let powerFail = 0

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
      }
    }

    return { online, degraded, los, powerFail }
  }, [onusGeoJson])

  const toggleKpiFilter = (target: OnuMapState) => {
    setLayers((l) => ({ ...l, onus: true }))
    setOnuStatusFilter((current) => (current === target ? 'All' : target))
  }

  const activeToolBanner =
    mapTool === 'create-nap'
      ? 'Haz clic en el mapa para ubicar la nueva caja NAP'
      : mapTool === 'move-nap' && napDiagram
        ? `Haz clic o arrastra el marcador de ${napDiagram.name} para cambiar su ubicación`
        : mapTool === 'fiber'
          ? !draftOriginNode
            ? `Paso 2: Haz clic en un nodo de origen válido para cable ${fiberRouteType === 'Troncal' ? 'Troncal' : 'de Distribución'}`
            : !draftTargetNode
              ? `Paso 3–4: Marca postes en el mapa y haz clic en el nodo de destino desde ${draftOriginNode.name}`
              : `Tramo listo (${draftOriginNode.name} → ${draftTargetNode.name}). Pulsa Guardar en el panel.`
          : mapTool === 'reserve'
            ? 'Haz clic en el poste del mapa donde está la reserva de cable'
            : mapTool === 'coverage'
              ? 'Haz clic en el domicilio del cliente para consultar cobertura'
              : null

  return (
    <div className="relative h-full w-full overflow-hidden">
      <FtthMapCanvas
        theme={theme}
        olts={mapData?.olts ?? []}
        napBoxes={filteredNaps}
        cabinets={mapData?.cabinets ?? []}
        fiberRoutes={mapData?.fiberRoutes ?? []}
        cableReserves={mapData?.cableReserves ?? []}
        onusGeoJson={onusGeoJson}
        onuStatusFilter={onuStatusFilter}
        layers={layers}
        selectedNapId={selectedNapId}
        selectedOnuId={selectedOnu?.id ?? null}
        isMovingSelectedNap={mapTool === 'move-nap'}
        highlightedRouteIds={traceResult?.highlightedRouteIds ?? []}
        selectableNodeKeys={selectableNodeKeys}
        feasibility={feasibility}
        streetDropRoute={streetDropRoute}
        draftFiberWaypoints={combinedFiberWaypoints}
        draftFiberPolyline={draftFiberPolyline}
        pendingNewNapCoordinate={pendingNewNapCoordinate}
        focusCoordinate={focusCoordinate}
        mapTool={mapTool}
        onSelectNap={handleSelectNap}
        onSelectCabinet={handleSelectCabinet}
        onSelectOnu={(onu) => void handleSelectOnu(onu)}
        onSelectFiberRoute={(route) => void handleSelectFiberRoute(route)}
        onPickTopologyNode={handlePickTopologyNode}
        onMoveNapLocation={(napId, lat, lng) => void handleMoveNapLocation(napId, lat, lng)}
        onMapClick={handleMapClick}
      />

      <div className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 z-20 flex flex-col md:flex-row md:flex-wrap items-stretch md:items-start justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-1 rounded-xl border border-border bg-card/95 backdrop-blur-md p-1 shadow-lg overflow-x-auto no-scrollbar max-w-full">
          {(
            [
              { id: 'explore', label: 'Seleccionar', icon: MousePointer2 },
              { id: 'create-nap', label: 'Nueva NAP', icon: PlusSquare },
              { id: 'fiber', label: 'Trazar fibra', icon: Route },
              { id: 'reserve', label: 'Reserva', icon: PackagePlus },
              { id: 'coverage', label: 'Cobertura', icon: Compass },
            ] as const
          ).map((tool) => {
            const Icon = tool.icon
            const isActive = mapTool === tool.id
            return (
              <Button
                key={tool.id}
                size="sm"
                variant={isActive ? 'default' : 'ghost'}
                className="h-8 text-xs px-2.5 shrink-0"
                title={tool.label}
                onClick={() => activateTool(tool.id)}
              >
                <Icon className="h-3.5 w-3.5 sm:mr-1.5" />
                <span className="hidden sm:inline">{tool.label}</span>
              </Button>
            )
          })}

          <div className="hidden lg:flex items-center relative ml-1 pl-2 border-l border-border">
            <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-4 pointer-events-none" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar NAP o zona..."
              className="h-8 w-44 pl-7 text-xs bg-background/80"
            />
          </div>

          <div className="relative pl-1 border-l border-border">
            <Button
              size="sm"
              variant="ghost"
              className="h-8 text-xs px-2"
              onClick={() => setIsLayersMenuOpen((prev) => !prev)}
            >
              <Layers className="h-3.5 w-3.5 mr-1" />
              <span className="hidden md:inline">Capas</span>
              <ChevronDown className="h-3 w-3 ml-1" />
            </Button>

            {isLayersMenuOpen && (
              <div className="absolute right-0 mt-2 w-52 rounded-xl border border-border bg-card p-3 shadow-xl space-y-2.5 z-30">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Capas visibles
                </p>
                {(
                  [
                    { key: 'onus', label: 'ONUs / Clientes' },
                    { key: 'fiberRoutes', label: 'Rutas de fibra' },
                    { key: 'cabinets', label: 'Gabinetes / Muflas' },
                    { key: 'reserves', label: 'Reservas de cable' },
                  ] as const
                ).map((item) => (
                  <div key={item.key} className="flex items-center justify-between text-xs">
                    <span>{item.label}</span>
                    <Switch
                      checked={layers[item.key]}
                      onCheckedChange={(checked) =>
                        setLayers((prev) => ({ ...prev, [item.key]: checked }))
                      }
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-1 rounded-xl border border-border bg-card/95 backdrop-blur-md p-1 shadow-lg overflow-x-auto no-scrollbar self-start max-w-full">
          <button
            type="button"
            onClick={() => toggleKpiFilter('Online')}
            className={`flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
              onuStatusFilter === 'Online'
                ? 'bg-emerald-600 text-white'
                : 'hover:bg-muted text-foreground'
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span>{kpiCounts.online}</span>
            <span className="hidden xl:inline font-normal">Online</span>
          </button>
          <button
            type="button"
            onClick={() => toggleKpiFilter('Degraded')}
            className={`flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
              onuStatusFilter === 'Degraded'
                ? 'bg-amber-500 text-white'
                : 'hover:bg-muted text-foreground'
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            <span>{kpiCounts.degraded}</span>
            <span className="hidden xl:inline font-normal">Degradada</span>
          </button>
          <button
            type="button"
            onClick={() => toggleKpiFilter('Los')}
            className={`flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
              onuStatusFilter === 'Los'
                ? 'bg-rose-600 text-white'
                : 'hover:bg-muted text-foreground'
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-rose-500" />
            <span>{kpiCounts.los}</span>
            <span className="hidden xl:inline font-normal">LOS</span>
          </button>
          <button
            type="button"
            onClick={() => toggleKpiFilter('PowerFail')}
            className={`flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
              onuStatusFilter === 'PowerFail'
                ? 'bg-slate-600 text-white'
                : 'hover:bg-muted text-foreground'
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-slate-400" />
            <span>{kpiCounts.powerFail}</span>
            <span className="hidden xl:inline font-normal">Power</span>
          </button>
          {onuStatusFilter !== 'All' && (
            <Button
              size="icon"
              variant="ghost"
              className="h-6 w-6"
              title="Limpiar filtro"
              onClick={() => setOnuStatusFilter('All')}
            >
              <X className="h-3 w-3" />
            </Button>
          )}
        </div>
      </div>

      {activeToolBanner && (
        <div className="pointer-events-auto absolute top-16 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 rounded-full border border-primary/40 bg-card/95 backdrop-blur-md px-4 py-1.5 text-xs font-medium shadow-lg max-w-[92vw]">
          <span className="truncate text-foreground">{activeToolBanner}</span>
          <Button
            size="sm"
            variant="ghost"
            className="h-6 px-2 text-[11px] text-rose-600 dark:text-rose-400"
            onClick={cancelActiveTool}
          >
            Cancelar
          </Button>
        </div>
      )}

      <div className="pointer-events-auto absolute bottom-3 left-3 z-20 hidden sm:flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl border border-border bg-card/92 backdrop-blur-md px-3 py-2 text-[10px] text-muted-foreground shadow-md max-w-[460px]">
        <span className="inline-flex items-center gap-1 font-medium text-foreground">
          <span className="h-2.5 w-2.5 rounded-sm bg-violet-600" />
          OLT
        </span>
        <span className="inline-flex items-center gap-1 font-medium text-foreground">
          <span className="h-2.5 w-2.5 rounded-sm bg-sky-600" />
          Gabinete / Mufla
        </span>
        <span className="inline-flex items-center gap-1 font-medium text-foreground">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
          NAP
        </span>
        <span className="inline-flex items-center gap-1 font-medium text-foreground">
          <span className="h-1 w-4 rounded-full bg-violet-500" />
          Troncal
        </span>
        <span className="inline-flex items-center gap-1 font-medium text-foreground">
          <span className="h-0.5 w-4 border-t-2 border-dashed border-sky-500" />
          Distribución
        </span>
      </div>

      {isDrawerOpen && (
        <aside className="fixed inset-x-0 bottom-0 z-40 flex h-[74dvh] flex-col rounded-t-2xl border-t border-border bg-card/98 backdrop-blur-md shadow-2xl overflow-hidden md:absolute md:inset-x-auto md:top-16 md:right-3 md:bottom-3 md:h-auto md:w-[385px] md:max-w-[calc(100vw-1.5rem)] md:rounded-2xl md:border">
          <div className="flex justify-center pt-2 pb-1 md:hidden bg-muted/30">
            <span className="h-1 w-10 rounded-full bg-border" />
          </div>
          <div className="flex items-center justify-between border-b border-border px-3 py-2 bg-muted/30">
            <span className="text-xs font-semibold text-foreground">
              {drawerView === 'create-nap'
                ? 'Nueva Caja NAP'
                : drawerView === 'fiber-strands'
                  ? 'Hilos y Topología de Fibra'
                  : drawerView === 'coverage'
                    ? 'Consulta Rápida de Cobertura'
                    : drawerView === 'field'
                      ? fieldSubMode === 'fiber'
                        ? 'Trazado Guiado de Fibra'
                        : 'Registro de Reserva'
                      : selectedOnu
                        ? 'Detalle de ONU'
                        : selectedCabinet
                          ? 'Detalle de Gabinete'
                          : 'Inspector de Caja NAP'}
            </span>
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7"
              onClick={() => setIsDrawerOpen(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex-1 min-h-0 overflow-hidden">
            {drawerView === 'create-nap' && (
              <CreateNapPanel
                latitude={pendingNewNapCoordinate ? String(pendingNewNapCoordinate.lat) : coordLat}
                longitude={pendingNewNapCoordinate ? String(pendingNewNapCoordinate.lng) : coordLng}
                defaultCapacity={tenantConfig?.defaultNapPortCapacity ?? 16}
                isSaving={isSavingNap}
                onChangeLatitude={(val) => {
                  setCoordLat(val)
                  const lat = Number(val)
                  const lng = Number(coordLng)
                  if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
                    setPendingNewNapCoordinate({ lat, lng })
                  }
                }}
                onChangeLongitude={(val) => {
                  setCoordLng(val)
                  const lat = Number(coordLat)
                  const lng = Number(val)
                  if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
                    setPendingNewNapCoordinate({ lat, lng })
                  }
                }}
                onUseCurrentGps={handleUseCurrentGps}
                onSubmit={handleCreateNap}
                onCancel={cancelActiveTool}
              />
            )}

            {drawerView === 'fiber-strands' && (
              <FiberRouteStrandsPanel
                data={selectedFiberStrands}
                route={selectedFiberRoute}
                allNodes={allTopologyNodes}
                isLoading={isLoadingFiberStrands}
                isSaving={isSavingFiberStrands}
                onSaveChanges={handleSaveFiberStrands}
                onSaveTopology={handleSaveFiberRouteTopology}
                onClose={() => setIsDrawerOpen(false)}
              />
            )}

            {drawerView === 'coverage' && (
              <FeasibilityPanel
                latitude={coordLat}
                longitude={coordLng}
                radiusMeters={radiusMeters}
                result={feasibility}
                realDropDistanceMeters={realDropDistance}
                isRealStreetRoute={isRealStreetRoute}
                isLoading={isCheckingFeasibility}
                uncoveredDemand={uncoveredDemand}
                onChangeLatitude={setCoordLat}
                onChangeLongitude={setCoordLng}
                onChangeRadius={setRadiusMeters}
                onCheck={() => {
                  const lat = Number(coordLat)
                  const lng = Number(coordLng)
                  if (Number.isNaN(lat) || Number.isNaN(lng)) {
                    toast.error('Ingresa coordenadas válidas o un enlace de Google Maps.')
                    return
                  }
                  void runFeasibilityCheck(lat, lng, radiusMeters)
                }}
                onCheckCoordinates={(lat, lng) => {
                  setCoordLat(String(lat))
                  setCoordLng(String(lng))
                  void runFeasibilityCheck(lat, lng, radiusMeters)
                }}
                onSelectNapId={(napId) => void openNapDiagram(napId)}
                onClose={() => setIsDrawerOpen(false)}
              />
            )}

            {drawerView === 'field' && (
              <FieldModePanel
                subMode={fieldSubMode}
                latitude={coordLat}
                longitude={coordLng}
                fiberRouteType={fiberRouteType}
                fiberStrandCount={fiberStrandCount}
                selectedOriginNode={draftOriginNode}
                selectedTargetNode={draftTargetNode}
                validOriginNodes={validOriginNodes}
                validTargetNodes={validTargetNodes}
                fiberPoints={draftFiberPoints}
                fiberDistanceMeters={fiberDistanceMeters}
                snapToStreets={snapToStreets}
                isSnappingRoute={isSnappingRoute}
                isSaving={isSavingField}
                onChangeSubMode={(mode) => {
                  setFieldSubMode(mode)
                  setMapTool(mode === 'fiber' ? 'fiber' : 'reserve')
                }}
                onChangeFiberRouteType={(nextType) => {
                  setFiberRouteType(nextType)
                  setFiberStrandCount(nextType === 'Troncal' ? 48 : 12)
                  setDraftOriginNode(null)
                  setDraftTargetNode(null)
                  setDraftFiberPoints([])
                }}
                onChangeFiberStrandCount={setFiberStrandCount}
                onSelectOriginNode={setDraftOriginNode}
                onSelectTargetNode={setDraftTargetNode}
                onChangeLatitude={setCoordLat}
                onChangeLongitude={setCoordLng}
                onUseCurrentGps={handleUseCurrentGps}
                onChangeSnapToStreets={setSnapToStreets}
                onClearFiberPoints={() => {
                  setDraftOriginNode(null)
                  setDraftTargetNode(null)
                  setDraftFiberPoints([])
                  setDraftFiberPolyline([])
                  setFiberDistanceMeters(0)
                }}
                onUndoFiberPoint={() => setDraftFiberPoints((prev) => prev.slice(0, -1))}
                onRegisterReserve={handleRegisterReserve}
                onSaveFiberRoute={handleSaveFiberRoute}
                onClose={() => setIsDrawerOpen(false)}
              />
            )}

            {drawerView === 'inspector' && selectedOnu && (
              <OnuDetailPanel
                onu={selectedOnu}
                history={onuHistory}
                isLoadingHistory={isLoadingOnuHistory}
                isRefreshing={refreshingOnuId === selectedOnu.externalId}
                onRefreshSignal={() => void handleRefreshOnuSignal(selectedOnu.externalId)}
                onOpenNap={(napId) => void openNapDiagram(napId)}
                onCreateTicket={() =>
                  onCreateTicketWithContext({
                    title: `Revisión ONU ${selectedOnu.name}`,
                    category: selectedOnu.mapState === 'Online' ? 'Revision' : 'Averia',
                    priority: selectedOnu.mapState === 'Los' ? 'Alta' : 'Media',
                    onuId: selectedOnu.id,
                    napBoxId: selectedOnu.napBoxId,
                    referenceLabel: `${selectedOnu.name} (${selectedOnu.serialNumber})`,
                    latitude: null,
                    longitude: null,
                  })
                }
                onClose={() => {
                  setSelectedOnu(null)
                  setIsDrawerOpen(false)
                }}
              />
            )}

            {drawerView === 'inspector' && !selectedOnu && selectedCabinet && (
              <div className="flex h-full flex-col overflow-y-auto p-4 space-y-4">
                <PanelHeader
                  title={selectedCabinet.name}
                  subtitle={selectedCabinet.address ?? 'Gabinete de distribución troncal'}
                  icon={Box}
                  onClose={() => {
                    setSelectedCabinet(null)
                    setIsDrawerOpen(false)
                  }}
                />
                {selectedCabinet.note && (
                  <p className="rounded-lg border border-border bg-muted/40 p-2.5 text-xs text-muted-foreground">
                    {selectedCabinet.note}
                  </p>
                )}
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    className="flex-1 text-xs"
                    disabled={isLoadingTrace}
                    onClick={() => void handleTraceUpstream('Cabinet', selectedCabinet.id)}
                  >
                    <GitBranch className="h-3.5 w-3.5 mr-1.5" />
                    Rastrear origen (aguas arriba)
                  </Button>
                  {traceResult && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-xs"
                      onClick={() => setTraceResult(null)}
                    >
                      Limpiar
                    </Button>
                  )}
                </div>

                {traceResult && traceResult.targetNodeId === selectedCabinet.id && (
                  <div className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-3 space-y-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-600 dark:text-amber-400">
                      Cadena aguas arriba
                    </p>
                    <div className="space-y-1.5 text-xs">
                      {traceResult.upstreamChain.map((step, idx) => (
                        <div key={`${step.nodeType}-${step.nodeId}`} className="space-y-1">
                          {step.routeName && (
                            <div className="pl-3 text-[10px] text-muted-foreground">
                              ↓ {step.routeType === 'Troncal' ? 'Troncal' : 'Distribución'}{' '}
                              {step.strandCount}H ({step.routeName})
                            </div>
                          )}
                          <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-2.5 py-1.5">
                            {step.nodeType === 'Olt' ? (
                              <Cpu className="h-3.5 w-3.5 text-violet-500 shrink-0" />
                            ) : (
                              <Package className="h-3.5 w-3.5 text-sky-500 shrink-0" />
                            )}
                            <span className="font-medium truncate">{step.nodeName}</span>
                            <Badge variant="outline" className="ml-auto text-[10px]">
                              {idx === 0 ? 'Origen' : step.nodeType}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>

                    {traceResult.downstreamNodes.length > 0 && (
                      <div className="pt-2 border-t border-border/60 space-y-1.5">
                        <p className="text-[11px] font-semibold text-muted-foreground">
                          Cajas aguas abajo ({traceResult.downstreamNodes.length})
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {traceResult.downstreamNodes.map((child) => (
                            <Badge key={`${child.nodeType}-${child.nodeId}`} variant="secondary">
                              {child.nodeName}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {drawerView === 'inspector' && !selectedOnu && !selectedCabinet && napDiagram && (
              <NapDiagramPanel
                diagram={napDiagram}
                technicalSheet={napTechnicalSheet}
                photos={napPhotos}
                traceResult={
                  traceResult && traceResult.targetNodeId === napDiagram.napId
                    ? traceResult
                    : null
                }
                isLoading={isLoadingDiagram}
                isLoadingTrace={isLoadingTrace}
                isSavingSheet={isSavingSheet}
                isUploadingPhoto={isUploadingPhoto}
                refreshingOnuId={refreshingOnuId}
                isMockMode={tenantConfig?.useLocalMock ?? false}
                isMovingOnMap={mapTool === 'move-nap'}
                onClose={() => setIsDrawerOpen(false)}
                onChangeCapacity={handleChangeNapCapacity}
                onUpdateDetails={handleUpdateNapDetails}
                onToggleMoveOnMap={() =>
                  setMapTool((prev) => (prev === 'move-nap' ? 'explore' : 'move-nap'))
                }
                onDeleteNap={handleDeleteNap}
                onSaveTechnicalSheet={handleSaveTechnicalSheet}
                onUploadPhoto={handleUploadNapPhoto}
                onDeletePhoto={handleDeleteNapPhoto}
                onFetchPhotoUrl={fetchPhotoBlobUrl}
                onTraceUpstream={() => {
                  const isMufla =
                    napTechnicalSheet?.enclosureType === 'Mufla' ||
                    napTechnicalSheet?.enclosureType === 'CajaEmpalme'
                  void handleTraceUpstream(isMufla ? 'Mufla' : 'NapBox', napDiagram.napId)
                }}
                onClearTrace={() => setTraceResult(null)}
                onRefreshOnuSignal={handleRefreshOnuSignal}
                onSimulateOutage={handleSimulateOutage}
                onCreateTicket={() =>
                  onCreateTicketWithContext({
                    title: `Revisión caja ${napDiagram.name}`,
                    category: 'Revision',
                    priority: 'Media',
                    napBoxId: napDiagram.napId,
                    referenceLabel: `${napDiagram.name} (${napDiagram.zoneName})`,
                    latitude: napDiagram.latitude,
                    longitude: napDiagram.longitude,
                  })
                }
              />
            )}
          </div>
        </aside>
      )}
    </div>
  )
}
