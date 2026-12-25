import type { FtthApiPort } from '@/core/application/ports/ftthApiPort'
import type {
  CreateFiberRoutePayload,
  CreateNapBoxPayload,
  CreateTenantUserPayload,
  CreateTicketPayload,
  FieldPhotoCategory,
  ResolveTicketPayload,
  TicketPhotoStage,
  TicketStatus,
  TopologyNodeType,
  UpdateFiberRouteTopologyPayload,
  UpdateFiberStrandPayload,
  UpdateNapBoxPayload,
  UpdateNapTechnicalSheetPayload,
  UpdateTenantConfigPayload,
  UpdateTenantUserPayload,
  UpdateTicketPayload,
} from '@/core/domain/outside-plant/models'

export function createFtthUseCases(api: FtthApiPort) {
  return {
    login: (email: string, password: string) => api.login(email, password),
    getCurrentUser: () => api.getCurrentUser(),
    loadOutsidePlantMap: () => api.getOutsidePlantMap(),
    loadOnusGeoJson: () => api.getOnusGeoJson(),
    listOnusDirectory: (params?: {
      search?: string
      state?: string
      page?: number
      pageSize?: number
    }) => api.listOnusDirectory(params),
    listAlerts: (includeResolved = false) => api.listAlerts(includeResolved),
    getNapDiagram: (napId: string) => api.getNapPortDiagram(napId),
    createNapBox: (payload: CreateNapBoxPayload) => api.createNapBox(payload),
    updateNapBox: (napId: string, payload: UpdateNapBoxPayload) =>
      api.updateNapBox(napId, payload),
    updateNapLocation: (napId: string, latitude: number, longitude: number) =>
      api.updateNapLocation(napId, latitude, longitude),
    deleteNapBox: (napId: string) => api.deleteNapBox(napId),
    updateNapCapacity: (
      napId: string,
      portCapacity: number,
      fieldNote: string | null,
    ) => api.updateNapCapacity(napId, portCapacity, fieldNote),
    checkFeasibility: (latitude: number, longitude: number, radiusMeters: number) =>
      api.checkFeasibility(latitude, longitude, radiusMeters),
    listUncoveredDemand: (limit = 20) => api.getUncoveredDemand(limit),
    refreshOnuSignal: (onuExternalId: string) =>
      api.refreshSingleOnuSignal(onuExternalId),
    getOnuSignalHistory: (onuId: string, days = 7) =>
      api.getOnuSignalHistory(onuId, days),
    simulateNapOutage: (napId: string, cause: number) =>
      api.simulateNapOutage(napId, cause),
    traceFiberRoute: (payload: CreateFiberRoutePayload) => api.createFiberRoute(payload),
    updateFiberRouteTopology: (
      routeId: string,
      payload: UpdateFiberRouteTopologyPayload,
    ) => api.updateFiberRouteTopology(routeId, payload),
    traceNodeUpstream: (nodeType: TopologyNodeType, nodeId: string) =>
      api.traceNodeUpstream(nodeType, nodeId),
    registerFieldReserve: (
      label: string,
      lengthMeters: number,
      latitude: number,
      longitude: number,
      note: string | null,
    ) => api.registerCableReserve(label, lengthMeters, latitude, longitude, note),
    syncWithSmartOlt: () => api.syncSmartOlt(),
    getTenantConfig: () => api.getTenantConfig(),
    saveTenantConfig: (payload: UpdateTenantConfigPayload) =>
      api.updateTenantConfig(payload),
    testSmartOltConnection: (
      smartOltBaseUrl: string | null,
      smartOltApiKey: string | null,
    ) => api.testSmartOltConnection(smartOltBaseUrl, smartOltApiKey),
    listTenantUsers: () => api.listTenantUsers(),
    createTenantUser: (payload: CreateTenantUserPayload) => api.createTenantUser(payload),
    updateTenantUser: (userId: string, payload: UpdateTenantUserPayload) =>
      api.updateTenantUser(userId, payload),
    setTenantUserActive: (userId: string, isActive: boolean) =>
      api.setTenantUserActive(userId, isActive),
    listTickets: (params?: {
      status?: TicketStatus
      assignedToUserId?: string
      search?: string
    }) => api.listTickets(params),
    listTicketAssignees: () => api.listTicketAssignees(),
    createTicket: (payload: CreateTicketPayload) => api.createTicket(payload),
    updateTicket: (ticketId: string, payload: UpdateTicketPayload) =>
      api.updateTicket(ticketId, payload),
    resolveTicket: (ticketId: string, payload: ResolveTicketPayload) =>
      api.resolveTicket(ticketId, payload),
    listTicketPhotos: (ticketId: string) => api.listTicketPhotos(ticketId),
    uploadTicketPhoto: (
      ticketId: string,
      file: File,
      note: string | null,
      stage: TicketPhotoStage = 'Evidencia',
    ) => api.uploadTicketPhoto(ticketId, file, note, stage),
    fetchTicketPhotoBlobUrl: (photoId: string) => api.fetchTicketPhotoBlobUrl(photoId),
    deleteTicketPhoto: (photoId: string) => api.deleteTicketPhoto(photoId),
    getNapTechnicalSheet: (napId: string) => api.getNapTechnicalSheet(napId),
    updateNapTechnicalSheet: (napId: string, payload: UpdateNapTechnicalSheetPayload) =>
      api.updateNapTechnicalSheet(napId, payload),
    getFiberRouteStrands: (routeId: string) => api.getFiberRouteStrands(routeId),
    updateFiberRouteStrands: (routeId: string, strands: UpdateFiberStrandPayload[]) =>
      api.updateFiberRouteStrands(routeId, strands),
    listNapPhotos: (napId: string) => api.listNapPhotos(napId),
    uploadNapPhoto: (
      napId: string,
      file: File,
      category: FieldPhotoCategory,
      note: string | null,
    ) => api.uploadNapPhoto(napId, file, category, note),
    fetchPhotoBlobUrl: (photoId: string) => api.fetchPhotoBlobUrl(photoId),
    deleteFieldPhoto: (photoId: string) => api.deleteFieldPhoto(photoId),
  }
}

export type FtthUseCases = ReturnType<typeof createFtthUseCases>
