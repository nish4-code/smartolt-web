import * as React from 'react'
import {
  Bell,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  PlugZap,
  Radio,
  Save,
  Send,
  ShieldCheck,
  Webhook,
  XCircle,
} from 'lucide-react'
import type {
  SmartOltConnectionTestResult,
  TenantConfig,
  UpdateTenantConfigPayload,
} from '@/core/domain/outside-plant/models'
import { Badge } from '@/presentation/design-system/components/badge'
import { Button } from '@/presentation/design-system/components/button'
import { Input } from '@/presentation/design-system/components/input'
import { Switch } from '@/presentation/design-system/components/switch'

interface SettingsPageProps {
  config: TenantConfig | null
  currentUserId: string
  isSaving: boolean
  isTesting: boolean
  testResult: SmartOltConnectionTestResult | null
  onSave: (payload: UpdateTenantConfigPayload) => Promise<void>
  onTestConnection: (baseUrl: string, apiKey: string) => Promise<void>
}

type SettingsSectionId = 'general' | 'smartolt' | 'notifications' | 'security'

const SECTIONS: {
  id: SettingsSectionId
  label: string
  icon: React.ComponentType<{ className?: string }>
}[] = [
  { id: 'general', label: 'General del ISP', icon: Building2 },
  { id: 'smartolt', label: 'Conexión SmartOLT', icon: Radio },
  { id: 'notifications', label: 'Telegram y Webhooks', icon: Bell },
  { id: 'security', label: 'Seguridad y lectura', icon: ShieldCheck },
]

export function SettingsPage({
  config,
  isSaving,
  isTesting,
  testResult,
  onSave,
  onTestConnection,
}: SettingsPageProps) {
  const [activeSection, setActiveSection] = React.useState<SettingsSectionId>('general')
  const [ispName, setIspName] = React.useState(config?.ispName ?? '')
  const [defaultNapCapacity, setDefaultNapCapacity] = React.useState(
    config?.defaultNapPortCapacity ?? 16,
  )
  const [smartOltBaseUrl, setSmartOltBaseUrl] = React.useState(config?.smartOltBaseUrl ?? '')
  const [smartOltApiKey, setSmartOltApiKey] = React.useState('')
  const [showApiKey, setShowApiKey] = React.useState(false)
  const [useLocalMock, setUseLocalMock] = React.useState(config?.useLocalMock ?? true)
  const [telegramBotToken, setTelegramBotToken] = React.useState('')
  const [showBotToken, setShowBotToken] = React.useState(false)
  const [telegramChatId, setTelegramChatId] = React.useState(config?.telegramChatId ?? '')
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
      ispName: ispName.trim(),
      defaultNapPortCapacity: defaultNapCapacity,
      smartOltBaseUrl: smartOltBaseUrl.trim(),
      smartOltApiKey: smartOltApiKey.trim() || null,
      useLocalMock,
      telegramBotToken: telegramBotToken.trim() || null,
      telegramChatId: telegramChatId.trim() || null,
      webhookUrl: webhookUrl.trim() || null,
    })
    setSmartOltApiKey('')
    setTelegramBotToken('')
  }

  return (
    <div className="w-full p-4 md:p-6">
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        <aside className="w-full lg:w-56 shrink-0 space-y-1">
          <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Ajustes
          </p>
          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
            {SECTIONS.map((sec) => {
              const Icon = sec.icon
              const isActive = activeSection === sec.id
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveSection(sec.id)}
                  className={`flex items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-primary/10 text-primary font-semibold'
                      : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  {sec.label}
                </button>
              )
            })}
          </nav>

          {config && (
            <div className="hidden lg:block mt-6 rounded-xl border border-border/70 bg-muted/20 p-3.5 space-y-2 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Estado</span>
                <Badge variant={useLocalMock ? 'amber' : 'emerald'} className="text-[10px]">
                  {useLocalMock ? 'Demo local' : 'En vivo'}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Subdominio</span>
                <span className="font-mono text-foreground">{config.subdomain}</span>
              </div>
              <div className="pt-1 border-t border-border/60">
                <p className="text-[10px] text-muted-foreground">Última sincronización</p>
                <p className="font-medium text-foreground mt-0.5">
                  {config.lastSyncUtc
                    ? new Date(config.lastSyncUtc).toLocaleString('es-PE')
                    : 'Pendiente'}
                </p>
              </div>
            </div>
          )}
        </aside>

        <form onSubmit={(e) => void handleSubmit(e)} className="flex-1 w-full space-y-6">
          {activeSection === 'general' && (
            <section className="rounded-2xl border border-border/70 bg-card divide-y divide-border/60">
              <div className="p-5 md:p-6">
                <h2 className="text-sm font-semibold text-foreground">Identidad del ISP</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Información visible en el visor, reportes PDF de tickets y notificaciones.
                </p>
              </div>

              <div className="p-5 md:p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                <div className="md:col-span-4 space-y-0.5">
                  <label className="text-xs font-medium text-foreground">
                    Nombre comercial del ISP
                  </label>
                  <p className="text-[11px] text-muted-foreground">
                    Aparece en la barra lateral y cabeceras de reportes.
                  </p>
                </div>
                <div className="md:col-span-8">
                  <Input
                    value={ispName}
                    onChange={(e) => setIspName(e.target.value)}
                    placeholder="Ej. FibraAndes Telecom"
                    required
                    className="h-9 text-xs max-w-md"
                  />
                </div>
              </div>

              <div className="p-5 md:p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                <div className="md:col-span-4 space-y-0.5">
                  <label className="text-xs font-medium text-foreground">
                    Capacidad NAP predeterminada
                  </label>
                  <p className="text-[11px] text-muted-foreground">
                    Cantidad de puertos sugerida al crear nuevas cajas NAP en el mapa.
                  </p>
                </div>
                <div className="md:col-span-8 flex flex-wrap gap-2">
                  {[8, 16, 24, 32].map((cap) => (
                    <button
                      key={cap}
                      type="button"
                      onClick={() => setDefaultNapCapacity(cap)}
                      className={`rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        defaultNapCapacity === cap
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border/80 text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {cap} puertos
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}

          {activeSection === 'smartolt' && (
            <section className="rounded-2xl border border-border/70 bg-card divide-y divide-border/60">
              <div className="p-5 md:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-foreground">
                    Integración SmartOLT (Solo lectura GET)
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Sincroniza OLTs, cajas ODB/NAP y estado óptico sin ejecutar mutaciones en tu OLT.
                  </p>
                </div>
                <Badge variant={useLocalMock ? 'amber' : 'emerald'}>
                  {useLocalMock ? 'Modo Demo Local' : 'SmartOLT En Vivo'}
                </Badge>
              </div>

              <div className="p-5 md:p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                <div className="md:col-span-4 space-y-0.5">
                  <label className="text-xs font-medium text-foreground">
                    Usar simulador local (Modo Demo)
                  </label>
                  <p className="text-[11px] text-muted-foreground">
                    Desactívalo cuando ingreses tu subdominio y API key reales de SmartOLT.
                  </p>
                </div>
                <div className="md:col-span-8 flex items-center gap-3">
                  <Switch checked={useLocalMock} onCheckedChange={setUseLocalMock} />
                  <span className="text-xs text-muted-foreground">
                    {useLocalMock
                      ? 'Activo: usando datos simulados locales'
                      : 'Inactivo: consultando API real de SmartOLT'}
                  </span>
                </div>
              </div>

              <div className="p-5 md:p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                <div className="md:col-span-4 space-y-0.5">
                  <label className="text-xs font-medium text-foreground">URL de SmartOLT</label>
                  <p className="text-[11px] text-muted-foreground">
                    Solo se aceptan dominios HTTPS válidos de <span className="font-mono">*.smartolt.com</span>.
                  </p>
                </div>
                <div className="md:col-span-8">
                  <Input
                    value={smartOltBaseUrl}
                    onChange={(e) => setSmartOltBaseUrl(e.target.value)}
                    placeholder="https://tu-isp.smartolt.com"
                    className="h-9 text-xs font-mono max-w-md"
                  />
                </div>
              </div>

              <div className="p-5 md:p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                <div className="md:col-span-4 space-y-0.5">
                  <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                    <KeyRound className="h-3.5 w-3.5 text-muted-foreground" />
                    API Key (X-Token)
                  </label>
                  <p className="text-[11px] text-muted-foreground">
                    {config?.hasSmartOltApiKey
                      ? 'Ya existe una clave cifrada guardada. Escribe una nueva solo para reemplazarla.'
                      : 'Se almacena cifrada en el servidor y nunca se expone al navegador.'}
                  </p>
                </div>
                <div className="md:col-span-8 space-y-3">
                  <div className="relative max-w-md">
                    <Input
                      type={showApiKey ? 'text' : 'password'}
                      value={smartOltApiKey}
                      onChange={(e) => setSmartOltApiKey(e.target.value)}
                      placeholder={
                        config?.hasSmartOltApiKey
                          ? '••••••••••••••••••••••••'
                          : 'Pega aquí tu X-Token de SmartOLT'
                      }
                      className="h-9 pr-9 text-xs font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowApiKey((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      {showApiKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs"
                      disabled={isTesting}
                      onClick={() => void onTestConnection(smartOltBaseUrl, smartOltApiKey)}
                    >
                      <PlugZap className="h-3.5 w-3.5 mr-1.5 text-primary" />
                      {isTesting ? 'Probando conexión...' : 'Probar conexión'}
                    </Button>
                  </div>

                  {testResult && (
                    <div
                      className={`max-w-md rounded-xl border p-3 text-xs flex items-start gap-2.5 ${
                        testResult.success
                          ? 'border-emerald-500/35 bg-emerald-500/8 text-emerald-700 dark:text-emerald-300'
                          : 'border-rose-500/35 bg-rose-500/8 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {testResult.success ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p className="font-semibold">{testResult.message}</p>
                        {testResult.success && (
                          <p className="text-[11px] opacity-85 mt-0.5">
                            {testResult.totalOlts} OLTs detectadas · Latencia {testResult.latencyMs} ms
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          {activeSection === 'notifications' && (
            <section className="rounded-2xl border border-border/70 bg-card divide-y divide-border/60">
              <div className="p-5 md:p-6">
                <h2 className="text-sm font-semibold text-foreground">
                  Alertas automáticas de caídas masivas
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Recibe avisos inmediatos (con antispam y notificación de recuperación) cuando caiga
                  un puerto PON o una caja NAP.
                </p>
              </div>

              <div className="p-5 md:p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                <div className="md:col-span-4 space-y-0.5">
                  <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                    <Send className="h-3.5 w-3.5 text-muted-foreground" />
                    Telegram Bot Token
                  </label>
                  <p className="text-[11px] text-muted-foreground">
                    {config?.hasTelegramBotToken
                      ? 'Token guardado y cifrado. Déjalo vacío para mantener el actual.'
                      : 'Gratuito mediante @BotFather en Telegram.'}
                  </p>
                </div>
                <div className="md:col-span-8">
                  <div className="relative max-w-md">
                    <Input
                      type={showBotToken ? 'text' : 'password'}
                      value={telegramBotToken}
                      onChange={(e) => setTelegramBotToken(e.target.value)}
                      placeholder={
                        config?.hasTelegramBotToken
                          ? '••••••••••••••••••••••••'
                          : '123456789:AAH...'
                      }
                      className="h-9 pr-9 text-xs font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowBotToken((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      {showBotToken ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-5 md:p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                <div className="md:col-span-4 space-y-0.5">
                  <label className="text-xs font-medium text-foreground">Telegram Chat ID</label>
                  <p className="text-[11px] text-muted-foreground">
                    ID del grupo técnico o canal donde se enviarán las alertas.
                  </p>
                </div>
                <div className="md:col-span-8">
                  <Input
                    value={telegramChatId}
                    onChange={(e) => setTelegramChatId(e.target.value)}
                    placeholder="Ej. -1001987654321"
                    className="h-9 text-xs font-mono max-w-md"
                  />
                </div>
              </div>

              <div className="p-5 md:p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                <div className="md:col-span-4 space-y-0.5">
                  <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                    <Webhook className="h-3.5 w-3.5 text-muted-foreground" />
                    Webhook saliente (HTTPS)
                  </label>
                  <p className="text-[11px] text-muted-foreground">
                    Envía JSON estructurado hacia n8n, Make o Evolution API (WhatsApp).
                  </p>
                </div>
                <div className="md:col-span-8">
                  <Input
                    value={webhookUrl}
                    onChange={(e) => setWebhookUrl(e.target.value)}
                    placeholder="https://n8n.tu-dominio.com/webhook/ftth-alertas"
                    className="h-9 text-xs font-mono max-w-md"
                  />
                </div>
              </div>
            </section>
          )}

          {activeSection === 'security' && (
            <section className="rounded-2xl border border-border/70 bg-card divide-y divide-border/60">
              <div className="p-5 md:p-6">
                <h2 className="text-sm font-semibold text-foreground">
                  Garantías de seguridad y aislamiento
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Políticas activas aplicadas a nivel de servidor para proteger tu operación.
                </p>
              </div>
              <div className="p-5 md:p-6 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="rounded-xl border border-border/70 bg-muted/20 p-4 space-y-1.5">
                  <p className="font-semibold text-foreground">SmartOLT 100% Solo Lectura</p>
                  <p className="text-muted-foreground leading-relaxed">
                    El sistema únicamente ejecuta peticiones GET. Ninguna acción puede modificar o
                    desconfigurar tus OLTs.
                  </p>
                </div>
                <div className="rounded-xl border border-border/70 bg-muted/20 p-4 space-y-1.5">
                  <p className="font-semibold text-foreground">Secretos cifrados en reposo</p>
                  <p className="text-muted-foreground leading-relaxed">
                    Tu API Key de SmartOLT y el token de Telegram se cifran antes de guardarse en
                    base de datos.
                  </p>
                </div>
                <div className="rounded-xl border border-border/70 bg-muted/20 p-4 space-y-1.5">
                  <p className="font-semibold text-foreground">Aislamiento por Tenant JWT</p>
                  <p className="text-muted-foreground leading-relaxed">
                    Todas las consultas de mapas, clientes, tickets y fotos se filtran
                    estrictamente por el tenant de tu sesión.
                  </p>
                </div>
              </div>
            </section>
          )}

          {activeSection !== 'security' && (
            <div className="flex items-center justify-end gap-3 pt-1">
              <Button type="submit" size="sm" className="h-9 px-4 text-xs" disabled={isSaving}>
                <Save className="h-3.5 w-3.5 mr-1.5" />
                {isSaving ? 'Guardando cambios...' : 'Guardar configuración'}
              </Button>
            </div>
          )}
        </form>
      </div>
    </div>
  )
}
