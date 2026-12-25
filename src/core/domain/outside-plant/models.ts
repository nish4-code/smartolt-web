export type NapOperationalState =
  | 'Available'
  | 'Full'
  | 'FiberCut'
  | 'PowerOutage'

export type OutageCause =
  | 'None'
  | 'FiberCutLos'
  | 'PowerOutage'
  | 'UnknownOffline'

export type OnuStatus = 'Online' | 'Los' | 'PowerFail' | 'Offline'

export type OnuMapState = 'Online' | 'Degraded' | 'Los' | 'PowerFail' | 'Offline'

export type SignalQuality = 'Optimal' | 'Attenuated' | 'Critical' | 'Unknown'

export interface NapSummary {
  id: string
  smartOltOdbId: string
  externalId: string | null
  name: string
  zoneName: string
  latitude: number | null
  longitude: number | null
  portCapacity: number
  occupiedPorts: number
  freePorts: number
  onlineOnus: number
  losOnus: number
  powerFailOnus: number
  offlineOnus: number
  unassignedPortOnus: number
  operationalState: NapOperationalState
  fieldNote: string | null
  isManual: boolean
  enclosureType: EnclosureType
}

export interface OltSummary {
  id: string
  smartOltId: string
  name: string
  hardwareVersion: string
  ipAddress: string
  subscriptionExpired: boolean
  latitude: number | null
  longitude: number | null
}

export interface CabinetSummary {
  id: string
  name: string
  address: string | null
  note: string | null
  latitude: number | null
  longitude: number | null
}

export type TopologyNodeType = 'Olt' | 'Cabinet' | 'Mufla' | 'NapBox'

export interface TopologyNodeOption {
  nodeType: TopologyNodeType
  id: string
  name: string
  latitude: number | null
  longitude: number | null
}

export interface FiberRoute {
  id: string
  name: string
  strandCount: number
  routeType: 'Troncal' | 'Distribucion' | string
  coordinates: [number, number][]
  originNodeType: TopologyNodeType | null
  originNodeId: string | null
  originNodeName: string | null
  targetNodeType: TopologyNodeType | null
  targetNodeId: string | null
  targetNodeName: string | null
  usedStrandCount: number | null
  parentCableReference: string | null
  isLinked: boolean
}

export interface CreateFiberRoutePayload {
  name: string
  strandCount: number
  routeType: 'Troncal' | 'Distribucion'
  originNodeType: TopologyNodeType
  originNodeId: string
  targetNodeType: TopologyNodeType
  targetNodeId: string
  usedStrandCount: number | null
  parentCableReference: string | null
  coordinates: [number, number][]
}

export interface UpdateFiberRouteTopologyPayload {
  routeType: 'Troncal' | 'Distribucion'
  strandCount: number
  originNodeType: TopologyNodeType
  originNodeId: string
  targetNodeType: TopologyNodeType
  targetNodeId: string
  usedStrandCount: number | null
  parentCableReference: string | null
}

export interface TopologyTraceStep {
  nodeType: TopologyNodeType
  nodeId: string
  nodeName: string
  latitude: number | null
  longitude: number | null
  routeId: string | null
  routeName: string | null
  routeType: string | null
  strandCount: number | null
  parentCableReference: string | null
}

export interface TopologyTraceResult {
  targetNodeType: TopologyNodeType
  targetNodeId: string
  targetNodeName: string
  upstreamChain: TopologyTraceStep[]
  highlightedRouteIds: string[]
  downstreamNodes: TopologyTraceStep[]
}

export interface CableReserve {
  id: string
  label: string
  lengthMeters: number
  latitude: number
  longitude: number
  note: string | null
  recordedUtc: string
}

export interface MassOutageAlert {
  id: string
  scope: string
  referenceId: string
  referenceName: string
  cause: number | OutageCause
  affectedOnus: number
  totalOnus: number
  latitude: number | null
  longitude: number | null
  isActive: boolean
  telegramNotified: boolean
  detectedUtc: string
  resolvedUtc: string | null
}

export interface NetworkSummary {
  totalOlts: number
  expiredSubscriptionOlts: number
  totalNaps: number
  availableNaps: number
  fullNaps: number
  totalOnus: number
  onlineOnus: number
  losOnus: number
  powerFailOnus: number
  activeAlerts: number
}

export interface OutsidePlantMap {
  summary: NetworkSummary
  olts: OltSummary[]
  napBoxes: NapSummary[]
  cabinets: CabinetSummary[]
  fiberRoutes: FiberRoute[]
  cableReserves: CableReserve[]
  activeAlerts: MassOutageAlert[]
}

export interface NapPortDetail {
  portNumber: number
  isOccupied: boolean
  onuExternalId: string | null
  serialNumber: string | null
  customerName: string | null
  address: string | null
  sealNumber: string | null
  status: OnuStatus | null
  signalQuality: SignalQuality | null
  signal1310Dbm: number | null
  signal1490Dbm: number | null
  oltName: string | null
  ponLocation: string | null
  lastStatusChangeUtc: string | null
}

export interface NapPortDiagram {
  napId: string
  name: string
  externalId: string | null
  zoneName: string
  latitude: number | null
  longitude: number | null
  portCapacity: number
  occupiedPorts: number
  freePorts: number
  fieldNote: string | null
  isManual: boolean
  ports: NapPortDetail[]
  unassignedPortOnus: NapPortDetail[]
}

export interface CreateNapBoxPayload {
  name: string
  zoneName: string
  portCapacity: number
  latitude: number
  longitude: number
  fieldNote: string | null
}

export interface UpdateNapBoxPayload {
  name: string
  zoneName: string
  portCapacity: number
  fieldNote: string | null
}

export interface NapFeasibilityCandidate {
  napId: string
  name: string
  zoneName: string
  latitude: number
  longitude: number
  linearDistanceMeters: number
  estimatedDropCableMeters: number
  portCapacity: number
  freePorts: number
  isFeasible: boolean
}

export interface FeasibilityResult {
  hasCoverage: boolean
  queriedLatitude: number
  queriedLongitude: number
  radiusMeters: number
  recommendedNap: NapFeasibilityCandidate | null
  nearbyNaps: NapFeasibilityCandidate[]
}

export interface LiveOnuSignal {
  uniqueExternalId: string
  status: OnuStatus
  signalQuality: SignalQuality
  signal1310Dbm: number | null
  signal1490Dbm: number | null
  checkedUtc: string
}

export interface SyncResult {
  syncedOlts: number
  expiredSubscriptionOlts: number
  syncedNaps: number
  syncedCabinets: number
  syncedOnus: number
  detectedAlerts: number
  executedUtc: string
}

export interface TenantConfig {
  tenantId: string
  ispName: string
  subdomain: string
  defaultNapPortCapacity: number
  smartOltBaseUrl: string
  hasSmartOltApiKey: boolean
  useLocalMock: boolean
  telegramChatId: string | null
  hasTelegramBotToken: boolean
  webhookUrl: string | null
  lastSyncUtc: string | null
}

export interface UpdateTenantConfigPayload {
  ispName: string
  defaultNapPortCapacity: number
  smartOltBaseUrl: string
  smartOltApiKey: string | null
  useLocalMock: boolean
  telegramBotToken: string | null
  telegramChatId: string | null
  webhookUrl: string | null
}

export interface SmartOltConnectionTestResult {
  success: boolean
  totalOlts: number
  expiredSubscriptionOlts: number
  latencyMs: number
  message: string
}

export interface AuthenticatedUser {
  userId: string
  tenantId: string
  tenantName: string
  email: string
  fullName: string
  role: string
}

export interface LoginResponse {
  accessToken: string
  expiresUtc: string
  user: AuthenticatedUser
}

export interface OnuGeoJsonProperties {
  id: string
  externalId: string
  serialNumber: string
  name: string
  address: string | null
  status: OnuStatus
  signalQuality: SignalQuality
  mapState: OnuMapState
  signal1310: number | null
  signal1490: number | null
  napBoxId: string | null
  napName: string | null
  oltId: string
  oltName: string
  board: string
  port: string
  onuIndex: string
  odbPort: number | null
  sealNumber: string | null
  lastStatusChangeUtc: string
}

export interface OnuGeoJsonFeature {
  type: 'Feature'
  geometry: {
    type: 'Point'
    coordinates: [number, number]
  }
  properties: OnuGeoJsonProperties
}

export interface OnuGeoJsonCollection {
  type: 'FeatureCollection'
  features: OnuGeoJsonFeature[]
}

export interface CoverageQueryLog {
  id: string
  latitude: number
  longitude: number
  radiusMeters: number
  hasCoverage: boolean
  recommendedNapName: string | null
  nearestDistanceMeters: number | null
  queriedUtc: string
}

export interface OnuSignalPoint {
  signal1310Dbm: number | null
  signal1490Dbm: number | null
  recordedUtc: string
}

export interface OnuSignalHistory {
  onuId: string
  uniqueExternalId: string
  customerName: string
  serialNumber: string
  points: OnuSignalPoint[]
}

export function formatUserRoleLabel(role: string): string {
  switch (role) {
    case 'IspAdmin':
      return 'Admin ISP'
    case 'SalesRep':
      return 'Vendedor'
    case 'FieldTechnician':
      return 'Técnico'
    case 'NocOperator':
      return 'NOC'
    default:
      return role
  }
}

export type TicketCategory = 'Averia' | 'Instalacion' | 'Revision'
export type TicketPriority = 'Baja' | 'Media' | 'Alta' | 'Critica'
export type TicketStatus = 'Abierto' | 'EnProceso' | 'Resuelto'

export interface TicketMaterialItem {
  name: string
  quantity: number
  unit: string
}

export type TicketPhotoStage = 'Referencia' | 'Evidencia'

export interface TicketPhoto {
  id: string
  ticketId: string
  stage: TicketPhotoStage
  fileName: string
  contentType: string
  sizeBytes: number
  note: string | null
  uploadedByUserId: string | null
  createdUtc: string
}

export interface ResolveTicketPayload {
  resolutionNote: string
  workOutcome?: string | null
  materialsUsed?: TicketMaterialItem[]
  finalRxSignalDbm?: number | null
}

export interface SupportTicket {
  id: string
  code: string
  title: string
  description: string | null
  category: TicketCategory
  priority: TicketPriority
  status: TicketStatus
  napBoxId: string | null
  onuId: string | null
  alertId: string | null
  customerName: string | null
  customerPhone: string | null
  address: string | null
  scheduledVisitUtc: string | null
  referenceLabel: string | null
  latitude: number | null
  longitude: number | null
  assignedToUserId: string | null
  assignedToName: string | null
  resolutionNote: string | null
  workOutcome: string | null
  finalRxSignalDbm: number | null
  materialsUsed: TicketMaterialItem[]
  photoCount: number
  createdUtc: string
  resolvedUtc: string | null
}

export interface TicketAssignee {
  userId: string
  fullName: string
  role: string
}

export interface CreateTicketPayload {
  title: string
  description: string | null
  category: TicketCategory
  priority: TicketPriority
  napBoxId: string | null
  onuId: string | null
  alertId: string | null
  customerName?: string | null
  customerPhone?: string | null
  address?: string | null
  scheduledVisitUtc?: string | null
  referenceLabel: string | null
  latitude: number | null
  longitude: number | null
  assignedToUserId: string | null
}

export interface UpdateTicketPayload {
  status?: TicketStatus
  priority?: TicketPriority
  assignedToUserId?: string | null
  clearAssignee?: boolean
}

export interface OnuDirectoryItem {
  id: string
  externalId: string
  serialNumber: string
  name: string
  address: string | null
  status: OnuStatus
  signalQuality: SignalQuality
  mapState: OnuMapState
  signal1310Dbm: number | null
  signal1490Dbm: number | null
  oltId: string
  oltName: string
  board: string
  port: string
  onuIndex: string
  napBoxId: string | null
  napName: string | null
  napZone: string | null
  odbPort: number | null
  latitude: number | null
  longitude: number | null
  lastStatusChangeUtc: string
}

export interface PagedOnuDirectory {
  items: OnuDirectoryItem[]
  totalCount: number
  page: number
  pageSize: number
  totalPages: number
}

export interface TenantUser {
  id: string
  email: string
  fullName: string
  role: string
  isActive: boolean
  createdUtc: string
  assignedOpenTicketsCount: number
  resolvedTicketsCount: number
  totalAssignedTicketsCount: number
}

export interface CreateTenantUserPayload {
  email: string
  fullName: string
  password: string
  role: 'IspAdmin' | 'NocOperator' | 'FieldTechnician' | 'SalesRep'
}

export interface UpdateTenantUserPayload {
  fullName: string
  role: 'IspAdmin' | 'NocOperator' | 'FieldTechnician' | 'SalesRep'
  newPassword?: string | null
}

export type EnclosureType = 'Nap' | 'Mufla' | 'CajaEmpalme'
export type PhysicalCapacityStatus = 'ConEspacio' | 'AlLimite' | 'Saturada'
export type FiberStrandStatus = 'Libre' | 'Ocupado' | 'Reservado' | 'Danado'
export type FieldPhotoCategory = 'Interior' | 'Exterior' | 'Etiqueta'

export interface NapSplitter {
  id: string
  splitterType: string
  outputCount: number
  trunkFiberConnection: string | null
  note: string | null
}

export interface NapTechnicalSheet {
  napId: string
  enclosureType: EnclosureType
  physicalCapacityStatus: PhysicalCapacityStatus
  freePassThroughStrands: number | null
  passThroughNote: string | null
  splitters: NapSplitter[]
}

export interface UpsertNapSplitterPayload {
  splitterType: string
  outputCount: number
  trunkFiberConnection: string | null
  note: string | null
}

export interface UpdateNapTechnicalSheetPayload {
  enclosureType: EnclosureType
  physicalCapacityStatus: PhysicalCapacityStatus
  freePassThroughStrands: number | null
  passThroughNote: string | null
  splitters: UpsertNapSplitterPayload[]
}

export interface FiberStrand {
  id: string
  strandNumber: number
  bufferTubeNumber: number
  colorName: string
  status: FiberStrandStatus
  usedByNote: string | null
}

export interface FiberRouteStrands {
  routeId: string
  routeName: string
  strandCount: number
  routeType: string
  freeCount: number
  occupiedCount: number
  reservedCount: number
  damagedCount: number
  strands: FiberStrand[]
}

export interface UpdateFiberStrandPayload {
  strandNumber: number
  status: FiberStrandStatus
  usedByNote: string | null
}

export interface FieldPhoto {
  id: string
  napBoxId: string
  category: FieldPhotoCategory
  fileName: string
  contentType: string
  sizeBytes: number
  note: string | null
  uploadedByUserId: string | null
  createdUtc: string
}

export function normalizeOutageCause(cause: number | OutageCause): OutageCause {
  if (typeof cause === 'string') {
    return cause
  }

  switch (cause) {
    case 1:
      return 'FiberCutLos'
    case 2:
      return 'PowerOutage'
    case 3:
      return 'UnknownOffline'
    default:
      return 'None'
  }
}

export function formatOpticalPowerDbm(value: number | null): string {
  if (value === null || Number.isNaN(value)) {
    return 'Sin lectura'
  }

  return `${value.toFixed(2)} dBm`
}
