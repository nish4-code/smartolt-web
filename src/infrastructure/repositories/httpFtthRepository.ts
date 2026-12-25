import type { FtthApiPort } from '@/core/application/ports/ftthApiPort'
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

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? ''
const ACCESS_TOKEN_STORAGE_KEY = 'visor-ftth-access-token'

let unauthorizedHandler: (() => void) | null = null

export function getStoredAccessToken(): string | null {
  return window.localStorage.getItem(ACCESS_TOKEN_STORAGE_KEY)
}

export function setStoredAccessToken(token: string): void {
  window.localStorage.setItem(ACCESS_TOKEN_STORAGE_KEY, token)
}

export function clearStoredAccessToken(): void {
  window.localStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY)
}

export function registerUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler
}

async function requestJson<T>(
  path: string,
  init?: RequestInit,
  skipAuthRedirect = false,
): Promise<T> {
  const token = getStoredAccessToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init?.headers as Record<string, string> | undefined) ?? {}),
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
  })

  if (response.status === 401 && !skipAuthRedirect) {
    clearStoredAccessToken()
    unauthorizedHandler?.()
  }

  if (!response.ok) {
    let serverMessage: string | null = null
    try {
      const payload = (await response.json()) as { message?: string }
      if (typeof payload.message === 'string' && payload.message.trim().length > 0) {
        serverMessage = payload.message
      }
    } catch {
      serverMessage = null
    }
    throw new Error(serverMessage ?? `HTTP error ${response.status} calling ${path}`)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}

export const httpFtthRepository: FtthApiPort = {
  login: (email, password) =>
    requestJson<LoginResponse>(
      '/api/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      },
      true,
    ),

  getCurrentUser: () => requestJson<AuthenticatedUser>('/api/auth/me'),

  getOutsidePlantMap: () =>
    requestJson<OutsidePlantMap>('/api/outside-plant/map'),

  getOnusGeoJson: () =>
    requestJson<OnuGeoJsonCollection>('/api/outside-plant/onus/geojson'),

  listOnusDirectory: (params) => {
    const query = new URLSearchParams()
    if (params?.search?.trim()) {
      query.set('search', params.search.trim())
    }
    if (params?.state && params.state !== 'All') {
      query.set('state', params.state)
    }
    if (params?.page) {
      query.set('page', String(params.page))
    }
    if (params?.pageSize) {
      query.set('pageSize', String(params.pageSize))
    }
    const qs = query.toString()
    return requestJson<PagedOnuDirectory>(`/api/optical-network/onus${qs ? `?${qs}` : ''}`)
  },

  listAlerts: (includeResolved = false) =>
    requestJson<MassOutageAlert[]>(
      `/api/outage-monitoring/alerts${includeResolved ? '?includeResolved=true' : ''}`,
    ),

  getNapPortDiagram: (napId) =>
    requestJson<NapPortDiagram>(`/api/outside-plant/naps/${napId}/ports`),

  createNapBox: (payload: CreateNapBoxPayload) =>
    requestJson<NapPortDiagram>('/api/outside-plant/naps', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateNapBox: (napId: string, payload: UpdateNapBoxPayload) =>
    requestJson<NapPortDiagram>(`/api/outside-plant/naps/${napId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  updateNapLocation: (napId: string, latitude: number, longitude: number) =>
    requestJson<NapPortDiagram>(`/api/outside-plant/naps/${napId}/location`, {
      method: 'PATCH',
      body: JSON.stringify({ latitude, longitude }),
    }),

  deleteNapBox: (napId: string) =>
    requestJson<void>(`/api/outside-plant/naps/${napId}`, {
      method: 'DELETE',
    }),

  updateNapCapacity: (napId, portCapacity, fieldNote) =>
    requestJson<NapPortDiagram>(`/api/outside-plant/naps/${napId}/capacity`, {
      method: 'PATCH',
      body: JSON.stringify({ portCapacity, fieldNote }),
    }),

  checkFeasibility: (latitude, longitude, radiusMeters) =>
    requestJson<FeasibilityResult>('/api/feasibility/coverage', {
      method: 'POST',
      body: JSON.stringify({ latitude, longitude, radiusMeters }),
    }),

  getUncoveredDemand: (limit = 20) =>
    requestJson<CoverageQueryLog[]>(`/api/feasibility/uncovered?limit=${limit}`),

  refreshSingleOnuSignal: (onuExternalId) =>
    requestJson<LiveOnuSignal>(
      `/api/optical-network/onus/${encodeURIComponent(onuExternalId)}/refresh-signal`,
      { method: 'POST' },
    ),

  getOnuSignalHistory: (onuId, days = 7) =>
    requestJson<OnuSignalHistory>(
      `/api/optical-network/onus/${encodeURIComponent(onuId)}/signal-history?days=${days}`,
    ),

  simulateNapOutage: (napId, cause) =>
    requestJson<MassOutageAlert[]>('/api/outage-monitoring/simulate-outage', {
      method: 'POST',
      body: JSON.stringify({ napId, cause }),
    }),

  createFiberRoute: (payload: CreateFiberRoutePayload) =>
    requestJson<FiberRoute>('/api/outside-plant/fiber-routes', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateFiberRouteTopology: (
    routeId: string,
    payload: UpdateFiberRouteTopologyPayload,
  ) =>
    requestJson<FiberRoute>(`/api/outside-plant/fiber-routes/${routeId}/topology`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  traceNodeUpstream: (nodeType: TopologyNodeType, nodeId: string) =>
    requestJson<TopologyTraceResult>(
      `/api/outside-plant/nodes/${encodeURIComponent(nodeType)}/${encodeURIComponent(nodeId)}/trace-upstream`,
    ),

  registerCableReserve: (label, lengthMeters, latitude, longitude, note) =>
    requestJson<CableReserve>('/api/outside-plant/cable-reserves', {
      method: 'POST',
      body: JSON.stringify({ label, lengthMeters, latitude, longitude, note }),
    }),

  syncSmartOlt: () =>
    requestJson<SyncResult>('/api/smartolt-sync/run', {
      method: 'POST',
    }),

  getTenantConfig: () =>
    requestJson<TenantConfig>('/api/tenant-administration/config'),

  updateTenantConfig: (payload: UpdateTenantConfigPayload) =>
    requestJson<TenantConfig>('/api/tenant-administration/config', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  testSmartOltConnection: (smartOltBaseUrl, smartOltApiKey) =>
    requestJson<SmartOltConnectionTestResult>('/api/tenant-administration/test-connection', {
      method: 'POST',
      body: JSON.stringify({ smartOltBaseUrl, smartOltApiKey }),
    }),

  listTenantUsers: () =>
    requestJson<TenantUser[]>('/api/tenant-administration/users'),

  createTenantUser: (payload: CreateTenantUserPayload) =>
    requestJson<TenantUser>('/api/tenant-administration/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateTenantUser: (userId: string, payload: UpdateTenantUserPayload) =>
    requestJson<TenantUser>(`/api/tenant-administration/users/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  setTenantUserActive: (userId: string, isActive: boolean) =>
    requestJson<TenantUser>(`/api/tenant-administration/users/${userId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    }),

  listTickets: (params) => {
    const query = new URLSearchParams()
    if (params?.status) {
      query.set('status', params.status)
    }
    if (params?.assignedToUserId) {
      query.set('assignedToUserId', params.assignedToUserId)
    }
    if (params?.search?.trim()) {
      query.set('search', params.search.trim())
    }
    const qs = query.toString()
    return requestJson<SupportTicket[]>(`/api/tickets${qs ? `?${qs}` : ''}`)
  },

  listTicketAssignees: () =>
    requestJson<TicketAssignee[]>('/api/tickets/assignees'),

  createTicket: (payload: CreateTicketPayload) =>
    requestJson<SupportTicket>('/api/tickets', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateTicket: (ticketId: string, payload: UpdateTicketPayload) =>
    requestJson<SupportTicket>(`/api/tickets/${ticketId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  resolveTicket: (ticketId: string, payload: ResolveTicketPayload) =>
    requestJson<SupportTicket>(`/api/tickets/${ticketId}/resolve`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  listTicketPhotos: (ticketId: string) =>
    requestJson<TicketPhoto[]>(`/api/tickets/${ticketId}/photos`),

  uploadTicketPhoto: async (
    ticketId: string,
    file: File,
    note: string | null,
    stage: TicketPhotoStage = 'Evidencia',
  ) => {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('stage', stage)
    if (note) {
      formData.append('note', note)
    }

    const token = getStoredAccessToken()
    const headers: Record<string, string> = {}
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }

    const response = await fetch(`${API_BASE_URL}/api/tickets/${ticketId}/photos`, {
      method: 'POST',
      headers,
      body: formData,
    })

    if (response.status === 401) {
      clearStoredAccessToken()
      unauthorizedHandler?.()
    }

    if (!response.ok) {
      let message: string | null = null
      try {
        const errPayload = (await response.json()) as { message?: string }
        if (typeof errPayload.message === 'string' && errPayload.message.trim().length > 0) {
          message = errPayload.message
        }
      } catch {
        message = null
      }
      throw new Error(message ?? `HTTP error ${response.status} subiendo foto del ticket`)
    }

    return (await response.json()) as TicketPhoto
  },

  fetchTicketPhotoBlobUrl: async (photoId: string) => {
    const token = getStoredAccessToken()
    const headers: Record<string, string> = {}
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }

    const response = await fetch(`${API_BASE_URL}/api/tickets/photos/${photoId}`, {
      headers,
    })

    if (response.status === 401) {
      clearStoredAccessToken()
      unauthorizedHandler?.()
    }

    if (!response.ok) {
      throw new Error(`HTTP error ${response.status} cargando foto del ticket`)
    }

    const blob = await response.blob()
    return URL.createObjectURL(blob)
  },

  deleteTicketPhoto: (photoId: string) =>
    requestJson<void>(`/api/tickets/photos/${photoId}`, {
      method: 'DELETE',
    }),

  getNapTechnicalSheet: (napId: string) =>
    requestJson<NapTechnicalSheet>(`/api/outside-plant/naps/${napId}/technical-sheet`),

  updateNapTechnicalSheet: (napId: string, payload: UpdateNapTechnicalSheetPayload) =>
    requestJson<NapTechnicalSheet>(`/api/outside-plant/naps/${napId}/technical-sheet`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  getFiberRouteStrands: (routeId: string) =>
    requestJson<FiberRouteStrands>(`/api/outside-plant/fiber-routes/${routeId}/strands`),

  updateFiberRouteStrands: (routeId: string, strands: UpdateFiberStrandPayload[]) =>
    requestJson<FiberRouteStrands>(`/api/outside-plant/fiber-routes/${routeId}/strands`, {
      method: 'PATCH',
      body: JSON.stringify({ strands }),
    }),

  listNapPhotos: (napId: string) =>
    requestJson<FieldPhoto[]>(`/api/outside-plant/naps/${napId}/photos`),

  uploadNapPhoto: async (
    napId: string,
    file: File,
    category: FieldPhotoCategory,
    note: string | null,
  ) => {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('category', category)
    if (note) {
      formData.append('note', note)
    }

    const token = getStoredAccessToken()
    const headers: Record<string, string> = {}
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }

    const response = await fetch(`${API_BASE_URL}/api/outside-plant/naps/${napId}/photos`, {
      method: 'POST',
      headers,
      body: formData,
    })

    if (response.status === 401) {
      clearStoredAccessToken()
      unauthorizedHandler?.()
    }

    if (!response.ok) {
      let message: string | null = null
      try {
        const payload = (await response.json()) as { message?: string }
        if (typeof payload.message === 'string' && payload.message.trim().length > 0) {
          message = payload.message
        }
      } catch {
        message = null
      }
      throw new Error(message ?? `HTTP error ${response.status} subiendo foto`)
    }

    return (await response.json()) as FieldPhoto
  },

  fetchPhotoBlobUrl: async (photoId: string) => {
    const token = getStoredAccessToken()
    const headers: Record<string, string> = {}
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }

    const response = await fetch(`${API_BASE_URL}/api/outside-plant/photos/${photoId}`, {
      headers,
    })

    if (response.status === 401) {
      clearStoredAccessToken()
      unauthorizedHandler?.()
    }

    if (!response.ok) {
      throw new Error(`HTTP error ${response.status} cargando foto`)
    }

    const blob = await response.blob()
    return URL.createObjectURL(blob)
  },

  deleteFieldPhoto: (photoId: string) =>
    requestJson<void>(`/api/outside-plant/photos/${photoId}`, {
      method: 'DELETE',
    }),
}
