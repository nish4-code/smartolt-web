import type {
  AuthenticatedUser,
  CableReserve,
  CoverageQueryLog,
  CreateFiberRoutePayload,
  CreateNapBoxPayload,
  CreateTenantUserPayload,
  CreateTicketPayload,
  FeasibilityResult,
  FiberRoute,
  FiberRouteStrands,
  FieldPhoto,
  FieldPhotoCategory,
  LiveOnuSignal,
  LoginResponse,
  MassOutageAlert,
  NapPortDiagram,
  NapTechnicalSheet,
  OnuGeoJsonCollection,
  OnuSignalHistory,
  OutsidePlantMap,
  PagedOnuDirectory,
  ResolveTicketPayload,
  SmartOltConnectionTestResult,
  SupportTicket,
  SyncResult,
  TenantConfig,
  TenantUser,
  TicketAssignee,
  TicketPhoto,
  TicketPhotoStage,
  TicketStatus,
  TopologyNodeType,
  TopologyTraceResult,
  UpdateFiberRouteTopologyPayload,
  UpdateFiberStrandPayload,
  UpdateNapBoxPayload,
  UpdateNapTechnicalSheetPayload,
  UpdateTenantConfigPayload,
  UpdateTenantUserPayload,
  UpdateTicketPayload,
} from '@/core/domain/outside-plant/models'

export interface FtthApiPort {
  login(email: string, password: string): Promise<LoginResponse>
  getCurrentUser(): Promise<AuthenticatedUser>
  getOutsidePlantMap(): Promise<OutsidePlantMap>
  getOnusGeoJson(): Promise<OnuGeoJsonCollection>
  listOnusDirectory(params?: {
    search?: string
    state?: string
    page?: number
    pageSize?: number
  }): Promise<PagedOnuDirectory>
  listAlerts(includeResolved?: boolean): Promise<MassOutageAlert[]>
  getNapPortDiagram(napId: string): Promise<NapPortDiagram>
  createNapBox(payload: CreateNapBoxPayload): Promise<NapPortDiagram>
  updateNapBox(napId: string, payload: UpdateNapBoxPayload): Promise<NapPortDiagram>
  updateNapLocation(
    napId: string,
    latitude: number,
    longitude: number,
  ): Promise<NapPortDiagram>
  deleteNapBox(napId: string): Promise<void>
  updateNapCapacity(
    napId: string,
    portCapacity: number,
    fieldNote: string | null,
  ): Promise<NapPortDiagram>
  checkFeasibility(
    latitude: number,
    longitude: number,
    radiusMeters: number,
  ): Promise<FeasibilityResult>
  getUncoveredDemand(limit?: number): Promise<CoverageQueryLog[]>
  refreshSingleOnuSignal(onuExternalId: string): Promise<LiveOnuSignal>
  getOnuSignalHistory(onuId: string, days?: number): Promise<OnuSignalHistory>
  simulateNapOutage(napId: string, cause: number): Promise<MassOutageAlert[]>
  createFiberRoute(payload: CreateFiberRoutePayload): Promise<FiberRoute>
  updateFiberRouteTopology(
    routeId: string,
    payload: UpdateFiberRouteTopologyPayload,
  ): Promise<FiberRoute>
  traceNodeUpstream(
    nodeType: TopologyNodeType,
    nodeId: string,
  ): Promise<TopologyTraceResult>
  registerCableReserve(
    label: string,
    lengthMeters: number,
    latitude: number,
    longitude: number,
    note: string | null,
  ): Promise<CableReserve>
  syncSmartOlt(): Promise<SyncResult>
  getTenantConfig(): Promise<TenantConfig>
  updateTenantConfig(payload: UpdateTenantConfigPayload): Promise<TenantConfig>
  testSmartOltConnection(
    smartOltBaseUrl: string | null,
    smartOltApiKey: string | null,
  ): Promise<SmartOltConnectionTestResult>
  listTenantUsers(): Promise<TenantUser[]>
  createTenantUser(payload: CreateTenantUserPayload): Promise<TenantUser>
  updateTenantUser(
    userId: string,
    payload: UpdateTenantUserPayload,
  ): Promise<TenantUser>
  setTenantUserActive(userId: string, isActive: boolean): Promise<TenantUser>
  listTickets(params?: {
    status?: TicketStatus
    assignedToUserId?: string
    search?: string
  }): Promise<SupportTicket[]>
  listTicketAssignees(): Promise<TicketAssignee[]>
  createTicket(payload: CreateTicketPayload): Promise<SupportTicket>
  updateTicket(ticketId: string, payload: UpdateTicketPayload): Promise<SupportTicket>
  resolveTicket(ticketId: string, payload: ResolveTicketPayload): Promise<SupportTicket>
  listTicketPhotos(ticketId: string): Promise<TicketPhoto[]>
  uploadTicketPhoto(
    ticketId: string,
    file: File,
    note: string | null,
    stage?: TicketPhotoStage,
  ): Promise<TicketPhoto>
  fetchTicketPhotoBlobUrl(photoId: string): Promise<string>
  deleteTicketPhoto(photoId: string): Promise<void>
  getNapTechnicalSheet(napId: string): Promise<NapTechnicalSheet>
  updateNapTechnicalSheet(
    napId: string,
    payload: UpdateNapTechnicalSheetPayload,
  ): Promise<NapTechnicalSheet>
  getFiberRouteStrands(routeId: string): Promise<FiberRouteStrands>
  updateFiberRouteStrands(
    routeId: string,
    strands: UpdateFiberStrandPayload[],
  ): Promise<FiberRouteStrands>
  listNapPhotos(napId: string): Promise<FieldPhoto[]>
  uploadNapPhoto(
    napId: string,
    file: File,
    category: FieldPhotoCategory,
    note: string | null,
  ): Promise<FieldPhoto>
  fetchPhotoBlobUrl(photoId: string): Promise<string>
  deleteFieldPhoto(photoId: string): Promise<void>
}
