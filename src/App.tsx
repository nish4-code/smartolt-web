import * as React from 'react'
import { Toaster, toast } from 'sonner'
import { createFtthUseCases } from '@/core/application/outside-plant/ftthUseCases'
import type {
  AuthenticatedUser,
  CoverageQueryLog,
  CreateTenantUserPayload,
  CreateTicketPayload,
  OnuGeoJsonCollection,
  OutsidePlantMap,
  ResolveTicketPayload,
  SmartOltConnectionTestResult,
  SupportTicket,
  TenantConfig,
  TenantUser,
  TicketAssignee,
  UpdateTenantConfigPayload,
  UpdateTenantUserPayload,
  UpdateTicketPayload,
} from '@/core/domain/outside-plant/models'
import {
  clearStoredAccessToken,
  getStoredAccessToken,
  httpFtthRepository,
  registerUnauthorizedHandler,
  setStoredAccessToken,
} from '@/infrastructure/repositories/httpFtthRepository'
import { ThemeProvider } from '@/presentation/design-system/theme/ThemeProvider'
import { LoginView } from '@/presentation/features/auth/LoginView'
import type { TicketDraftContext } from '@/presentation/features/tickets/TicketsPanel'
import { AppShell } from '@/presentation/layout/AppShell'
import { useAppRouter } from '@/presentation/navigation/useAppRouter'
import { AlertsPage } from '@/presentation/pages/AlertsPage'
import { ClientsPage } from '@/presentation/pages/ClientsPage'
import { CoveragePage } from '@/presentation/pages/CoveragePage'
import { DashboardPage } from '@/presentation/pages/DashboardPage'
import { MapPage } from '@/presentation/pages/MapPage'
import { SettingsPage } from '@/presentation/pages/SettingsPage'
import { TicketsPage } from '@/presentation/pages/TicketsPage'
import { WorkersPage } from '@/presentation/pages/WorkersPage'

const ftthUseCases = createFtthUseCases(httpFtthRepository)

interface AuthenticatedWorkspaceProps {
  currentUser: AuthenticatedUser
  onLogout: () => void
}

function AuthenticatedWorkspace({ currentUser, onLogout }: AuthenticatedWorkspaceProps) {
  const { route, navigate, openOnMap } = useAppRouter()
  const isAdmin = currentUser.role === 'IspAdmin'

  const [mapData, setMapData] = React.useState<OutsidePlantMap | null>(null)
  const [onusGeoJson, setOnusGeoJson] = React.useState<OnuGeoJsonCollection | null>(null)
  const [uncoveredDemand, setUncoveredDemand] = React.useState<CoverageQueryLog[]>([])
  const [tenantConfig, setTenantConfig] = React.useState<TenantConfig | null>(null)
  const [isSyncing, setIsSyncing] = React.useState(false)

  const [tickets, setTickets] = React.useState<SupportTicket[]>([])
  const [ticketAssignees, setTicketAssignees] = React.useState<TicketAssignee[]>([])
  const [ticketDraft, setTicketDraft] = React.useState<TicketDraftContext | null>(null)
  const [isLoadingTickets, setIsLoadingTickets] = React.useState(false)
  const [isSavingTicket, setIsSavingTicket] = React.useState(false)

  const [tenantUsers, setTenantUsers] = React.useState<TenantUser[]>([])
  const [isLoadingUsers, setIsLoadingUsers] = React.useState(false)
  const [isSavingUser, setIsSavingUser] = React.useState(false)

  const [isSavingConfig, setIsSavingConfig] = React.useState(false)
  const [isTestingConnection, setIsTestingConnection] = React.useState(false)
  const [connectionTestResult, setConnectionTestResult] =
    React.useState<SmartOltConnectionTestResult | null>(null)

  const loadInitialData = React.useCallback(async () => {
    try {
      const [outsidePlant, config, onusCollection, demand] = await Promise.all([
        ftthUseCases.loadOutsidePlantMap(),
        ftthUseCases.getTenantConfig(),
        ftthUseCases.loadOnusGeoJson(),
        ftthUseCases.listUncoveredDemand(30),
      ])
      setMapData(outsidePlant)
      setTenantConfig(config)
      setOnusGeoJson(onusCollection)
      setUncoveredDemand(demand)
    } catch {
      toast.error('No se pudo conectar con la API de planta externa.')
    }
  }, [])

  const loadTicketsAndTeam = React.useCallback(async () => {
    try {
      setIsLoadingTickets(true)
      const [ticketList, assigneeList] = await Promise.all([
        ftthUseCases.listTickets(),
        ftthUseCases.listTicketAssignees(),
      ])
      setTickets(ticketList)
      setTicketAssignees(assigneeList)
    } catch {
      toast.error('No se pudieron cargar los tickets.')
    } finally {
      setIsLoadingTickets(false)
    }
  }, [])

  const loadTenantUsers = React.useCallback(async () => {
    if (!isAdmin) {
      return
    }
    try {
      setIsLoadingUsers(true)
      const list = await ftthUseCases.listTenantUsers()
      setTenantUsers(list)
    } catch {
      toast.error('No se pudo cargar la lista de trabajadores.')
    } finally {
      setIsLoadingUsers(false)
    }
  }, [isAdmin])

  React.useEffect(() => {
    void loadInitialData()
    void loadTicketsAndTeam()
    void loadTenantUsers()
  }, [loadInitialData, loadTenantUsers, loadTicketsAndTeam])

  const handleSyncSmartOlt = async () => {
    try {
      setIsSyncing(true)
      const result = await ftthUseCases.syncWithSmartOlt()
      await loadInitialData()
      toast.success(
        `SmartOLT sincronizado: ${result.syncedNaps} NAPs y ${result.syncedOnus} ONUs.`,
      )
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : 'Falló la sincronización con SmartOLT.',
      )
    } finally {
      setIsSyncing(false)
    }
  }

  const handleCreateTicketWithContext = React.useCallback(
    (draft: TicketDraftContext) => {
      setTicketDraft(draft)
      navigate('/tickets')
    },
    [navigate],
  )

  const handleCreateTicket = async (
    payload: CreateTicketPayload,
  ): Promise<SupportTicket | null> => {
    try {
      setIsSavingTicket(true)
      const created = await ftthUseCases.createTicket(payload)
      setTickets((prev) => [created, ...prev])
      if (isAdmin) {
        void loadTenantUsers()
      }
      toast.success(`Ticket ${created.code} creado.`)
      return created
    } catch (error) {
      toast.error(
        error instanceof Error && error.message ? error.message : 'No se pudo crear el ticket.',
      )
      return null
    } finally {
      setIsSavingTicket(false)
    }
  }

  const handleUpdateTicket = async (ticketId: string, payload: UpdateTicketPayload) => {
    try {
      setIsSavingTicket(true)
      const updated = await ftthUseCases.updateTicket(ticketId, payload)
      setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
      if (isAdmin) {
        void loadTenantUsers()
      }
      toast.success(`Ticket ${updated.code} actualizado.`)
    } catch {
      toast.error('No se pudo actualizar el ticket.')
    } finally {
      setIsSavingTicket(false)
    }
  }

  const handleResolveTicket = async (
    ticketId: string,
    payload: ResolveTicketPayload,
  ): Promise<SupportTicket | null> => {
    try {
      setIsSavingTicket(true)
      const resolved = await ftthUseCases.resolveTicket(ticketId, payload)
      setTickets((prev) => prev.map((t) => (t.id === resolved.id ? resolved : t)))
      if (isAdmin) {
        void loadTenantUsers()
      }
      toast.success(`Ticket ${resolved.code} cerrado y reporte generado.`)
      return resolved
    } catch (error) {
      toast.error(
        error instanceof Error && error.message ? error.message : 'No se pudo cerrar el ticket.',
      )
      return null
    } finally {
      setIsSavingTicket(false)
    }
  }

  const handleCreateTenantUser = async (payload: CreateTenantUserPayload) => {
    try {
      setIsSavingUser(true)
      const created = await ftthUseCases.createTenantUser(payload)
      setTenantUsers((prev) => [created, ...prev])
      await loadTicketsAndTeam()
      toast.success(`Trabajador ${created.fullName} creado.`)
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : 'No se pudo crear el trabajador.',
      )
    } finally {
      setIsSavingUser(false)
    }
  }

  const handleUpdateTenantUser = async (userId: string, payload: UpdateTenantUserPayload) => {
    try {
      setIsSavingUser(true)
      const updated = await ftthUseCases.updateTenantUser(userId, payload)
      setTenantUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)))
      await loadTicketsAndTeam()
      toast.success(`Datos de ${updated.fullName} actualizados.`)
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : 'No se pudo actualizar el trabajador.',
      )
    } finally {
      setIsSavingUser(false)
    }
  }

  const handleToggleTenantUserActive = async (userId: string, isActive: boolean) => {
    try {
      setIsSavingUser(true)
      const updated = await ftthUseCases.setTenantUserActive(userId, isActive)
      setTenantUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)))
      await loadTicketsAndTeam()
      toast.success(
        `${updated.fullName} ${updated.isActive ? 'activado' : 'desactivado'}.`,
      )
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : 'No se pudo cambiar el estado del trabajador.',
      )
    } finally {
      setIsSavingUser(false)
    }
  }

  const handleSaveTenantConfig = async (payload: UpdateTenantConfigPayload) => {
    try {
      setIsSavingConfig(true)
      const updated = await ftthUseCases.saveTenantConfig(payload)
      setTenantConfig(updated)
      toast.success('Configuración del tenant guardada con cifrado seguro.')
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : 'No se pudo actualizar la configuración del tenant.',
      )
    } finally {
      setIsSavingConfig(false)
    }
  }

  const handleTestSmartOlt = async (baseUrl: string, apiKey: string) => {
    try {
      setIsTestingConnection(true)
      const result = await ftthUseCases.testSmartOltConnection(
        baseUrl || null,
        apiKey || null,
      )
      setConnectionTestResult(result)
      if (result.success) {
        toast.success(result.message)
      } else {
        toast.error(result.message)
      }
    } catch {
      toast.error('No se pudo ejecutar la prueba de conexión con SmartOLT.')
    } finally {
      setIsTestingConnection(false)
    }
  }

  const openTicketsCount = React.useMemo(
    () => tickets.filter((t) => t.status !== 'Resuelto').length,
    [tickets],
  )
  const activeAlertsCount = mapData?.summary.activeAlerts ?? 0

  return (
    <AppShell
      currentPath={route.path}
      user={currentUser}
      isMockMode={tenantConfig?.useLocalMock ?? true}
      isSyncing={isSyncing}
      openTicketsCount={openTicketsCount}
      activeAlertsCount={activeAlertsCount}
      onNavigate={(path) => navigate(path)}
      onSyncSmartOlt={() => void handleSyncSmartOlt()}
      onLogout={onLogout}
    >
      {route.path === '/resumen' && (
        <DashboardPage
          mapData={mapData}
          onusGeoJson={onusGeoJson}
          tickets={tickets}
          onNavigate={(path) => navigate(path)}
          onOpenOnMap={openOnMap}
          onCreateTicketWithContext={handleCreateTicketWithContext}
        />
      )}

      {route.path === '/mapa' && (
        <MapPage
          useCases={ftthUseCases}
          mapData={mapData}
          onusGeoJson={onusGeoJson}
          uncoveredDemand={uncoveredDemand}
          tenantConfig={tenantConfig}
          deepLinkSearch={route.search}
          onRefreshMapData={loadInitialData}
          onRefreshOnusGeoJson={setOnusGeoJson}
          onRefreshUncoveredDemand={setUncoveredDemand}
          onCreateTicketWithContext={handleCreateTicketWithContext}
        />
      )}

      {route.path === '/tickets' && (
        <TicketsPage
          useCases={ftthUseCases}
          tickets={tickets}
          assignees={ticketAssignees}
          draft={ticketDraft}
          isLoading={isLoadingTickets}
          isSaving={isSavingTicket}
          onConsumeDraft={() => setTicketDraft(null)}
          onRefreshTickets={loadTicketsAndTeam}
          onCreateTicket={handleCreateTicket}
          onUpdateTicket={handleUpdateTicket}
          onResolveTicket={handleResolveTicket}
          onOpenOnMap={openOnMap}
        />
      )}

      {route.path === '/clientes' && (
        <ClientsPage
          useCases={ftthUseCases}
          onOpenOnMap={openOnMap}
          onCreateTicketWithContext={handleCreateTicketWithContext}
        />
      )}

      {route.path === '/trabajadores' && (
        <WorkersPage
          isAdmin={isAdmin}
          currentUserId={currentUser.userId}
          users={tenantUsers}
          isLoading={isLoadingUsers}
          isSaving={isSavingUser}
          onCreateUser={handleCreateTenantUser}
          onUpdateUser={handleUpdateTenantUser}
          onToggleUserActive={handleToggleTenantUserActive}
        />
      )}

      {route.path === '/alertas' && (
        <AlertsPage
          useCases={ftthUseCases}
          onOpenOnMap={openOnMap}
          onCreateTicketWithContext={handleCreateTicketWithContext}
        />
      )}

      {route.path === '/cobertura' && (
        <CoveragePage
          useCases={ftthUseCases}
          uncoveredDemand={uncoveredDemand}
          onRefreshUncoveredDemand={setUncoveredDemand}
          onOpenOnMap={openOnMap}
        />
      )}

      {route.path === '/configuracion' && (
        <SettingsPage
          config={tenantConfig}
          currentUserId={currentUser.userId}
          isSaving={isSavingConfig}
          isTesting={isTestingConnection}
          testResult={connectionTestResult}
          onSave={handleSaveTenantConfig}
          onTestConnection={handleTestSmartOlt}
        />
      )}
    </AppShell>
  )
}

function AppAuthGate() {
  const [currentUser, setCurrentUser] = React.useState<AuthenticatedUser | null>(null)
  const [isCheckingSession, setIsCheckingSession] = React.useState(true)
  const [isSubmittingLogin, setIsSubmittingLogin] = React.useState(false)
  const [loginError, setLoginError] = React.useState<string | null>(null)

  const handleUnauthorized = React.useCallback(() => {
    clearStoredAccessToken()
    setCurrentUser(null)
  }, [])

  React.useEffect(() => {
    registerUnauthorizedHandler(handleUnauthorized)
    return () => registerUnauthorizedHandler(null)
  }, [handleUnauthorized])

  React.useEffect(() => {
    const token = getStoredAccessToken()
    if (!token) {
      setIsCheckingSession(false)
      return
    }

    void ftthUseCases
      .getCurrentUser()
      .then((user) => {
        setCurrentUser(user)
      })
      .catch(() => {
        clearStoredAccessToken()
        setCurrentUser(null)
      })
      .finally(() => {
        setIsCheckingSession(false)
      })
  }, [])

  const handleLogin = async (email: string, password: string) => {
    try {
      setIsSubmittingLogin(true)
      setLoginError(null)
      const response = await ftthUseCases.login(email, password)
      setStoredAccessToken(response.accessToken)
      setCurrentUser(response.user)
      toast.success(`Bienvenido, ${response.user.fullName}.`)
    } catch (error) {
      setLoginError(
        error instanceof Error && error.message
          ? error.message
          : 'No se pudo iniciar sesión. Verifica tus credenciales.',
      )
    } finally {
      setIsSubmittingLogin(false)
    }
  }

  const handleLogout = () => {
    clearStoredAccessToken()
    setCurrentUser(null)
    toast.info('Sesión cerrada.')
  }

  if (isCheckingSession) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-background text-sm text-muted-foreground">
        Verificando sesión...
      </div>
    )
  }

  if (!currentUser) {
    return (
      <LoginView
        isSubmitting={isSubmittingLogin}
        errorMessage={loginError}
        onSubmit={handleLogin}
      />
    )
  }

  return <AuthenticatedWorkspace currentUser={currentUser} onLogout={handleLogout} />
}

export function App() {
  return (
    <ThemeProvider>
      <AppAuthGate />
      <Toaster position="bottom-right" richColors />
    </ThemeProvider>
  )
}

export default App
