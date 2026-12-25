import * as React from 'react'
import {
  CheckCircle2,
  KeyRound,
  PlugZap,
  Save,
  Send,
  Settings,
  ShieldCheck,
  UserPlus,
  Users,
  Webhook,
} from 'lucide-react'
import {
  formatUserRoleLabel,
  type CreateTenantUserPayload,
  type SmartOltConnectionTestResult,
  type TenantConfig,
  type TenantUser,
  type UpdateTenantConfigPayload,
} from '@/core/domain/outside-plant/models'
import { Badge } from '@/presentation/design-system/components/badge'
import { Button } from '@/presentation/design-system/components/button'
import { Input } from '@/presentation/design-system/components/input'
import { PanelHeader } from '@/presentation/design-system/components/panel-header'
import { ScrollArea } from '@/presentation/design-system/components/scroll-area'
import { Switch } from '@/presentation/design-system/components/switch'
import { cn } from '@/presentation/design-system/cn'

interface TenantConfigPanelProps {
  config: TenantConfig | null
  currentUserId: string
  isAdmin: boolean
  users: TenantUser[]
  isLoadingUsers: boolean
  isSavingUser: boolean
  isSaving: boolean
  isTesting: boolean
  testResult: SmartOltConnectionTestResult | null
  onSave: (payload: UpdateTenantConfigPayload) => Promise<void>
  onTestConnection: (baseUrl: string, apiKey: string) => Promise<void>
  onCreateUser: (payload: CreateTenantUserPayload) => Promise<void>
  onToggleUserActive: (userId: string, isActive: boolean) => Promise<void>
  onClose: () => void
}

export function TenantConfigPanel({
  config,
  currentUserId,
  isAdmin,
  users,
  isLoadingUsers,
  isSavingUser,
  isSaving,
  isTesting,
  testResult,
  onSave,
  onTestConnection,
  onCreateUser,
  onToggleUserActive,
  onClose,
}: TenantConfigPanelProps) {
  const [activeTab, setActiveTab] = React.useState<'integration' | 'users'>('integration')
  const [newUserName, setNewUserName] = React.useState('')
  const [newUserEmail, setNewUserEmail] = React.useState('')
  const [newUserPassword, setNewUserPassword] = React.useState('')
  const [newUserRole, setNewUserRole] =
    React.useState<CreateTenantUserPayload['role']>('FieldTechnician')
  const [ispName, setIspName] = React.useState(config?.ispName ?? '')
  const [defaultNapCapacity, setDefaultNapCapacity] = React.useState(
    config?.defaultNapPortCapacity ?? 8,
  )
  const [smartOltBaseUrl, setSmartOltBaseUrl] = React.useState(
    config?.smartOltBaseUrl ?? '',
  )
  const [smartOltApiKey, setSmartOltApiKey] = React.useState('')
  const [useLocalMock, setUseLocalMock] = React.useState(config?.useLocalMock ?? true)
  const [telegramChatId, setTelegramChatId] = React.useState(
    config?.telegramChatId ?? '',
  )
  const [telegramBotToken, setTelegramBotToken] = React.useState('')
  const [webhookUrl, setWebhookUrl] = React.useState(config?.webhookUrl ?? '')

  React.useEffect(() => {
    if (!config) {
      return
    }
    setIspName(config.ispName)
    setDefaultNapCapacity(config.defaultNapPortCapacity)
    setSmartOltBaseUrl(config.smartOltBaseUrl)
    setUseLocalMock(config.useLocalMock)
    setTelegramChatId(config.telegramChatId ?? '')
    setWebhookUrl(config.webhookUrl ?? '')
  }, [config])

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    await onSave({
      ispName,
      defaultNapPortCapacity: defaultNapCapacity,
      smartOltBaseUrl,
      smartOltApiKey: smartOltApiKey.trim() || null,
      useLocalMock,
      telegramBotToken: telegramBotToken.trim() || null,
      telegramChatId: telegramChatId.trim() || null,
      webhookUrl: webhookUrl.trim() || null,
    })
    setSmartOltApiKey('')
    setTelegramBotToken('')
  }

  const handleCreateUserSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    await onCreateUser({
      fullName: newUserName.trim(),
      email: newUserEmail.trim(),
      password: newUserPassword,
      role: newUserRole,
    })
    setNewUserName('')
    setNewUserEmail('')
    setNewUserPassword('')
  }

  return (
    <aside className="flex h-full w-full flex-col bg-card">
      <PanelHeader
        icon={Settings}
        title="Configuración del ISP"
        subtitle="SmartOLT (solo lectura), alertas y equipo de trabajo"
        onClose={onClose}
      />

      {isAdmin && (
        <div className="border-b border-border bg-muted/25 px-5 py-2.5">
          <div className="grid grid-cols-2 rounded-xl border border-border bg-secondary/70 p-1">
            <button
              type="button"
              onClick={() => setActiveTab('integration')}
              className={cn(
                'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-all',
                activeTab === 'integration'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Settings className="h-3.5 w-3.5" />
              Integración
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('users')}
              className={cn(
                'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-all',
                activeTab === 'users'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Users className="h-3.5 w-3.5" />
              Usuarios ({users.length})
            </button>
          </div>
        </div>
      )}

      <ScrollArea className="flex-1 px-5 py-4">
        {activeTab === 'users' && isAdmin ? (
          <div className="space-y-4">
            <form
              onSubmit={handleCreateUserSubmit}
              className="space-y-3 rounded-xl border border-border bg-muted/30 p-3.5"
            >
              <p className="font-display inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
                <UserPlus className="h-3.5 w-3.5 text-primary" />
                Nuevo integrante del equipo
              </p>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground">
                  Nombre completo
                </label>
                <Input
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  placeholder="Ej. Carlos Quispe"
                  required
                  className="h-8.5 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground">
                  Correo electrónico
                </label>
                <Input
                  type="email"
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  placeholder="tecnico@tu-isp.com"
                  required
                  className="h-8.5 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Contraseña (mín. 8)
                  </label>
                  <Input
                    type="password"
                    minLength={8}
                    value={newUserPassword}
                    onChange={(e) => setNewUserPassword(e.target.value)}
                    placeholder="********"
                    required
                    className="h-8.5 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">Rol</label>
                  <select
                    value={newUserRole}
                    onChange={(e) =>
                      setNewUserRole(e.target.value as CreateTenantUserPayload['role'])
                    }
                    className="h-8.5 w-full rounded-lg border border-input bg-card px-2 text-xs text-foreground"
                  >
                    <option value="FieldTechnician">Técnico</option>
                    <option value="NocOperator">NOC</option>
                    <option value="SalesRep">Vendedor</option>
                    <option value="IspAdmin">Admin ISP</option>
                  </select>
                </div>
              </div>

              <Button type="submit" size="default" className="w-full" disabled={isSavingUser}>
                <UserPlus className="h-3.5 w-3.5" />
                {isSavingUser ? 'Creando usuario...' : 'Agregar usuario'}
              </Button>
            </form>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-foreground">Equipo del ISP</p>
              {isLoadingUsers ? (
                <p className="text-xs text-muted-foreground">Cargando usuarios...</p>
              ) : (
                users.map((u) => {
                  const isSelf = u.id === currentUserId
                  return (
                    <div
                      key={u.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-border bg-muted/25 p-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-xs font-semibold text-foreground">
                            {u.fullName}
                          </p>
                          <Badge variant="secondary">{formatUserRoleLabel(u.role)}</Badge>
                        </div>
                        <p className="truncate font-mono text-[11px] text-muted-foreground">
                          {u.email}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-muted-foreground">
                          {u.isActive ? 'Activo' : 'Inactivo'}
                        </span>
                        <Switch
                          checked={u.isActive}
                          disabled={isSelf || isSavingUser}
                          onCheckedChange={(checked) => void onToggleUserActive(u.id, checked)}
                        />
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-3 rounded-xl border border-border bg-muted/30 p-3.5">
            <p className="font-display text-xs font-bold text-foreground">Perfil del ISP</p>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Nombre comercial
              </label>
              <Input
                value={ispName}
                onChange={(e) => setIspName(e.target.value)}
                required
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-muted-foreground">
                Capacidad inicial de NAPs
              </span>
              <div className="inline-flex rounded-lg border border-border bg-secondary/70 p-0.5">
                {[8, 16].map((capacity) => (
                  <button
                    key={capacity}
                    type="button"
                    onClick={() => setDefaultNapCapacity(capacity)}
                    className={cn(
                      'cursor-pointer rounded-md px-2.5 py-1 font-mono text-xs font-semibold transition-all',
                      defaultNapCapacity === capacity
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {capacity}P
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-border bg-muted/30 p-3.5">
            <div className="flex items-center justify-between">
              <p className="font-display text-xs font-bold text-foreground">Conexión SmartOLT</p>
              <Badge variant={useLocalMock ? 'secondary' : 'emerald'}>
                {useLocalMock ? 'Mock local' : 'Live GET'}
              </Badge>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border bg-card/80 px-3 py-2.5">
              <div>
                <p className="text-xs font-semibold text-foreground">Modo simulación local</p>
                <p className="text-[11px] text-muted-foreground">
                  Desactívalo para sincronizar con tu SmartOLT real
                </p>
              </div>
              <Switch checked={useLocalMock} onCheckedChange={setUseLocalMock} />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                URL base SmartOLT
              </label>
              <Input
                value={smartOltBaseUrl}
                onChange={(e) => setSmartOltBaseUrl(e.target.value)}
                placeholder="https://mi-isp.smartolt.com"
                className="font-mono text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
                  <KeyRound className="h-3.5 w-3.5" />
                  API Key solo lectura (X-Token)
                </label>
                {config?.hasSmartOltApiKey && (
                  <Badge variant="emerald">
                    <ShieldCheck className="h-3 w-3" />
                    Cifrada
                  </Badge>
                )}
              </div>
              <Input
                type="password"
                value={smartOltApiKey}
                onChange={(e) => setSmartOltApiKey(e.target.value)}
                placeholder="Dejar vacío para mantener la llave actual"
                className="font-mono text-xs"
              />
            </div>

            <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={isTesting}
              onClick={() => void onTestConnection(smartOltBaseUrl, smartOltApiKey)}
            >
              <PlugZap className="h-4 w-4 text-primary" />
              {isTesting ? 'Probando lectura en SmartOLT...' : 'Probar conexión SmartOLT'}
            </Button>

            {testResult && (
              <div
                className={cn(
                  'rounded-xl border p-3 text-xs text-foreground',
                  testResult.success
                    ? 'border-emerald-500/40 bg-emerald-500/10'
                    : 'border-rose-500/40 bg-rose-500/10',
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {testResult.success ? 'Conexión verificada' : 'Error de conexión'}
                  </span>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {testResult.latencyMs} ms
                  </span>
                </div>
                <p className="mt-1 text-muted-foreground">{testResult.message}</p>
              </div>
            )}
          </div>

          <div className="space-y-3 rounded-xl border border-border bg-muted/30 p-3.5">
            <div className="flex items-center justify-between">
              <span className="font-display inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
                <Send className="h-3.5 w-3.5 text-primary" />
                Alertas por Telegram
              </span>
              {config?.hasTelegramBotToken && <Badge variant="emerald">Activo</Badge>}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Bot Token</label>
              <Input
                type="password"
                value={telegramBotToken}
                onChange={(e) => setTelegramBotToken(e.target.value)}
                placeholder="Dejar vacío para mantener el token actual"
                className="font-mono text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Chat ID del grupo técnico
              </label>
              <Input
                value={telegramChatId}
                onChange={(e) => setTelegramChatId(e.target.value)}
                placeholder="-1001234567890"
                className="font-mono text-xs"
              />
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-border bg-muted/30 p-3.5">
            <div className="flex items-center justify-between">
              <span className="font-display inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
                <Webhook className="h-3.5 w-3.5 text-primary" />
                Webhook saliente (n8n / Evolution API)
              </span>
              {config?.webhookUrl && <Badge variant="emerald">Configurado</Badge>}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                URL HTTPS para eventos de caídas y recuperaciones
              </label>
              <Input
                type="url"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://n8n.mi-isp.com/webhook/ftth-alertas"
                className="font-mono text-xs"
              />
            </div>
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={isSaving}>
            <Save className="h-4 w-4" />
            {isSaving ? 'Guardando configuración...' : 'Guardar configuración'}
          </Button>
        </form>
        )}
      </ScrollArea>
    </aside>
  )
}
