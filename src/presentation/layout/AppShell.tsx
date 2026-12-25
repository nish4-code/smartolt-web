import * as React from 'react'
import {
  AlertTriangle,
  ClipboardList,
  Compass,
  LayoutDashboard,
  LogOut,
  Map as MapIcon,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Radio,
  RefreshCw,
  Settings,
  Sun,
  UserCog,
  Users,
  X,
} from 'lucide-react'
import {
  formatUserRoleLabel,
  type AuthenticatedUser,
} from '@/core/domain/outside-plant/models'
import { Badge } from '@/presentation/design-system/components/badge'
import { Button } from '@/presentation/design-system/components/button'
import { useTheme } from '@/presentation/design-system/theme/ThemeProvider'
import type { AppRoutePath } from '@/presentation/navigation/useAppRouter'

interface NavItemConfig {
  path: AppRoutePath
  label: string
  title: string
  subtitle: string
  icon: React.ComponentType<{ className?: string }>
  badgeKey?: 'tickets' | 'alerts'
}

const NAV_ITEMS: NavItemConfig[] = [
  {
    path: '/resumen',
    label: 'Resumen',
    title: 'Resumen Operativo',
    subtitle: 'Estado general de la red FTTH, incidencias y capacidad',
    icon: LayoutDashboard,
  },
  {
    path: '/mapa',
    label: 'Mapa FTTH',
    title: 'Mapa de Planta Externa',
    subtitle: 'Topología de fibra, cajas NAP, ONUs y trazado en campo',
    icon: MapIcon,
  },
  {
    path: '/tickets',
    label: 'Tickets',
    title: 'Tickets y Soporte',
    subtitle: 'Gestión de averías, instalaciones y seguimiento técnico',
    icon: ClipboardList,
    badgeKey: 'tickets',
  },
  {
    path: '/clientes',
    label: 'Clientes / ONUs',
    title: 'Directorio de Clientes y ONUs',
    subtitle: 'Potencia óptica, estado en línea y asignación por caja NAP',
    icon: Users,
  },
  {
    path: '/alertas',
    label: 'Alertas',
    title: 'Alertas de Red',
    subtitle: 'Caídas masivas activas e historial por puerto PON y caja NAP',
    icon: AlertTriangle,
    badgeKey: 'alerts',
  },
  {
    path: '/cobertura',
    label: 'Cobertura',
    title: 'Factibilidad y Demanda',
    subtitle: 'Consulta comercial de cobertura y zonas sin atención',
    icon: Compass,
  },
  {
    path: '/trabajadores',
    label: 'Trabajadores',
    title: 'Equipo del ISP',
    subtitle: 'Roles, acceso del personal y carga de tickets asignados',
    icon: UserCog,
  },
  {
    path: '/configuracion',
    label: 'Configuración',
    title: 'Configuración del Tenant',
    subtitle: 'Integración SmartOLT, Telegram, Webhook y parámetros del ISP',
    icon: Settings,
  },
]

interface AppShellProps {
  currentPath: AppRoutePath
  user: AuthenticatedUser
  isMockMode: boolean
  isSyncing: boolean
  openTicketsCount: number
  activeAlertsCount: number
  onNavigate: (path: AppRoutePath) => void
  onSyncSmartOlt: () => void
  onLogout: () => void
  children: React.ReactNode
}

export function AppShell({
  currentPath,
  user,
  isMockMode,
  isSyncing,
  openTicketsCount,
  activeAlertsCount,
  onNavigate,
  onSyncSmartOlt,
  onLogout,
  children,
}: AppShellProps) {
  const { theme, toggleTheme } = useTheme()
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false)

  const currentNav =
    NAV_ITEMS.find((item) => item.path === currentPath) ?? NAV_ITEMS[0]

  const isMapRoute = currentPath === '/mapa'

  const getBadgeCount = (key?: 'tickets' | 'alerts') => {
    if (key === 'tickets') {
      return openTicketsCount
    }
    if (key === 'alerts') {
      return activeAlertsCount
    }
    return 0
  }

  const handleSelectNav = (path: AppRoutePath) => {
    onNavigate(path)
    setMobileMenuOpen(false)
  }

  const renderNavItems = (collapsed: boolean) => (
    <nav className="flex-1 space-y-1 px-2.5 py-3 overflow-y-auto">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon
        const isActive = currentPath === item.path
        const count = getBadgeCount(item.badgeKey)
        const isAlertBadge = item.badgeKey === 'alerts'

        return (
          <button
            key={item.path}
            type="button"
            title={collapsed ? item.label : undefined}
            onClick={() => handleSelectNav(item.path)}
            className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
              isActive
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:bg-muted/80 hover:text-foreground'
            } ${collapsed ? 'justify-center px-0' : ''}`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {!collapsed && (
              <>
                <span className="truncate flex-1 text-left">{item.label}</span>
                {count > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                      isActive
                        ? 'bg-primary-foreground/20 text-primary-foreground'
                        : isAlertBadge
                          ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                          : 'bg-sky-500/15 text-sky-600 dark:text-sky-400'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </>
            )}
            {collapsed && count > 0 && (
              <span
                className={`absolute top-1.5 right-1.5 h-2 w-2 rounded-full ${
                  isAlertBadge ? 'bg-rose-500' : 'bg-sky-500'
                }`}
              />
            )}
          </button>
        )
      })}
    </nav>
  )

  return (
    <div className="flex h-[100dvh] w-screen overflow-hidden bg-background text-foreground">
      <aside
        className={`hidden md:flex flex-col shrink-0 border-r border-border bg-card transition-all duration-200 ${
          sidebarCollapsed ? 'w-16' : 'w-60'
        }`}
      >
        <div
          className={`flex h-14 items-center border-b border-border px-3 ${
            sidebarCollapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => handleSelectNav('/resumen')}
              className="flex items-center gap-2.5 min-w-0 cursor-pointer"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
                <Radio className="h-4 w-4" />
              </div>
              <div className="min-w-0 text-left">
                <p className="truncate text-sm font-bold tracking-tight text-foreground">
                  Visor FTTH
                </p>
                <p className="truncate text-[10px] text-muted-foreground">
                  {user.tenantName}
                </p>
              </div>
            </button>
          )}
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8 shrink-0"
            title={sidebarCollapsed ? 'Expandir menú' : 'Colapsar menú'}
            onClick={() => setSidebarCollapsed((prev) => !prev)}
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </Button>
        </div>

        {renderNavItems(sidebarCollapsed)}

        <div className="border-t border-border p-2.5 space-y-1.5">
          <button
            type="button"
            title={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
            onClick={toggleTheme}
            className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer ${
              sidebarCollapsed ? 'justify-center px-0' : ''
            }`}
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 shrink-0" />
            ) : (
              <Moon className="h-4 w-4 shrink-0" />
            )}
            {!sidebarCollapsed && (
              <span>{theme === 'dark' ? 'Tema claro' : 'Tema oscuro'}</span>
            )}
          </button>
        </div>
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <button
            type="button"
            aria-label="Cerrar menú"
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[82vw] flex-col border-r border-border bg-card shadow-2xl">
            <div className="flex h-14 items-center justify-between border-b border-border px-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <Radio className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-foreground">Visor FTTH</p>
                  <p className="truncate text-[10px] text-muted-foreground">
                    {user.tenantName}
                  </p>
                </div>
              </div>
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8"
                onClick={() => setMobileMenuOpen(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {renderNavItems(false)}

            <div className="border-t border-border p-3 space-y-2">
              <div className="rounded-lg border border-border bg-muted/40 px-3 py-2">
                <p className="truncate text-xs font-semibold text-foreground">
                  {user.fullName}
                </p>
                <p className="truncate text-[10px] text-muted-foreground">
                  {formatUserRoleLabel(user.role)} · {user.email}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1 text-xs"
                  onClick={toggleTheme}
                >
                  {theme === 'dark' ? (
                    <Sun className="h-3.5 w-3.5 mr-1.5" />
                  ) : (
                    <Moon className="h-3.5 w-3.5 mr-1.5" />
                  )}
                  {theme === 'dark' ? 'Claro' : 'Oscuro'}
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  className="flex-1 text-xs"
                  onClick={onLogout}
                >
                  <LogOut className="h-3.5 w-3.5 mr-1.5" />
                  Salir
                </Button>
              </div>
            </div>
          </aside>
        </div>
      )}

      <div className="flex flex-1 flex-col min-w-0 min-h-0 overflow-hidden">
        <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-card/95 backdrop-blur-sm px-3 md:px-5">
          <div className="flex items-center gap-2.5 min-w-0">
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8 md:hidden shrink-0"
              aria-label="Abrir menú de navegación"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu className="h-4 w-4" />
            </Button>
            <div className="min-w-0">
              <h1 className="truncate text-sm md:text-base font-bold tracking-tight text-foreground">
                {currentNav.title}
              </h1>
              <p className="hidden lg:block truncate text-[11px] text-muted-foreground">
                {currentNav.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Badge
              variant={isMockMode ? 'amber' : 'emerald'}
              className="hidden sm:inline-flex text-[10px] font-semibold"
            >
              {isMockMode ? 'Modo Demo' : 'SmartOLT En Vivo'}
            </Badge>

            <Button
              size="sm"
              variant="outline"
              className="h-8 text-xs px-2.5"
              disabled={isSyncing}
              title="Sincronizar con SmartOLT"
              onClick={onSyncSmartOlt}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline ml-1.5">Sincronizar</span>
            </Button>

            <div className="hidden md:flex items-center gap-2 border-l border-border pl-2.5 ml-0.5">
              <div className="text-right leading-tight max-w-[160px]">
                <p className="truncate text-xs font-semibold text-foreground">
                  {user.fullName}
                </p>
                <p className="truncate text-[10px] text-muted-foreground">
                  {formatUserRoleLabel(user.role)}
                </p>
              </div>
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                title="Cerrar sesión"
                onClick={onLogout}
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </header>

        <main
          className={
            isMapRoute
              ? 'relative flex-1 min-h-0 overflow-hidden'
              : 'flex-1 min-h-0 overflow-y-auto bg-background pb-20 md:pb-0'
          }
        >
          {children}
        </main>

        <nav
          aria-label="Navegación móvil"
          className="md:hidden shrink-0 border-t border-border bg-card/98 backdrop-blur-md px-1 pt-1 pb-[max(0.35rem,env(safe-area-inset-bottom))] z-30"
        >
          <div className="grid grid-cols-5 gap-0.5">
            {(
              [
                { path: '/resumen', label: 'Resumen', icon: LayoutDashboard, badge: 0 },
                { path: '/mapa', label: 'Mapa', icon: MapIcon, badge: 0 },
                {
                  path: '/tickets',
                  label: 'Tickets',
                  icon: ClipboardList,
                  badge: openTicketsCount,
                },
                { path: '/clientes', label: 'ONUs', icon: Users, badge: 0 },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon
              const isActive = currentPath === tab.path
              return (
                <button
                  key={tab.path}
                  type="button"
                  onClick={() => handleSelectNav(tab.path)}
                  className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'text-primary font-semibold'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <div className="relative">
                    <Icon className="h-5 w-5" />
                    {tab.badge > 0 && (
                      <span className="absolute -top-1 -right-2 rounded-full bg-primary px-1 text-[9px] font-bold leading-tight text-primary-foreground">
                        {tab.badge}
                      </span>
                    )}
                  </div>
                  <span className="truncate">{tab.label}</span>
                </button>
              )
            })}

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-medium transition-colors cursor-pointer ${
                ['/alertas', '/cobertura', '/trabajadores', '/configuracion'].includes(currentPath)
                  ? 'text-primary font-semibold'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <div className="relative">
                <Menu className="h-5 w-5" />
                {activeAlertsCount > 0 && (
                  <span className="absolute -top-1 -right-1.5 h-2 w-2 rounded-full bg-rose-500" />
                )}
              </div>
              <span>Más</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  )
}
