import * as React from 'react'
import {
  Activity,
  Compass,
  Eye,
  EyeOff,
  Layers,
  Lock,
  LogIn,
  Mail,
  Moon,
  Radio,
  ShieldCheck,
  Sun,
} from 'lucide-react'
import { Button } from '@/presentation/design-system/components/button'
import { Input } from '@/presentation/design-system/components/input'
import { useTheme } from '@/presentation/design-system/theme/ThemeProvider'

interface LoginViewProps {
  isSubmitting: boolean
  errorMessage: string | null
  onSubmit: (email: string, password: string) => Promise<void>
}

export function LoginView({ isSubmitting, errorMessage, onSubmit }: LoginViewProps) {
  const { theme, toggleTheme } = useTheme()
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [showPassword, setShowPassword] = React.useState(false)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    await onSubmit(email.trim(), password)
  }

  return (
    <div className="grid min-h-dvh w-screen bg-background text-foreground lg:grid-cols-[1.15fr_0.85fr]">
      <section className="gis-grid-pattern relative hidden flex-col justify-between overflow-hidden border-r border-[#1a2e44] bg-[#07111c] p-10 text-[#edf3f9] lg:flex xl:p-14">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full opacity-25 blur-3xl"
          style={{
            background: 'radial-gradient(circle, rgba(6,182,212,0.55) 0%, transparent 70%)',
          }}
        />
        <div
          className="pointer-events-none absolute -bottom-32 -left-24 h-96 w-96 rounded-full opacity-20 blur-3xl"
          style={{
            background: 'radial-gradient(circle, rgba(16,185,129,0.45) 0%, transparent 70%)',
          }}
        />

        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/30 bg-cyan-500/15 text-cyan-300">
              <Radio className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-base font-bold tracking-tight text-white">
                Visor FTTH
              </p>
              <p className="text-xs text-slate-400">
                Operación GIS y telemetría óptica sobre SmartOLT
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] font-medium text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Lectura GET segura
          </span>
        </div>

        <div className="relative z-10 my-auto max-w-xl py-8">
          <h1 className="font-display text-3xl font-bold leading-[1.15] tracking-tight text-white xl:text-4xl">
            Planta externa, factibilidad y alertas de red en una sola consola espacial.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-300">
            Visualiza cajas NAP, ocupación de splitters, rutas troncales y potencia óptica en
            tiempo real sin alterar la configuración operativa de tu OLT.
          </p>

          <div className="mt-8 rounded-2xl border border-[#1d334a] bg-[#0b1826]/90 p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between text-xs text-slate-400">
              <span className="font-medium text-slate-200">Topología óptica activa</span>
              <span className="font-mono text-[11px] text-cyan-300">1310 / 1490 nm</span>
            </div>

            <svg
              viewBox="0 0 520 156"
              className="h-36 w-full"
              role="img"
              aria-label="Diagrama de red óptica FTTH"
            >
              <path
                d="M 48 78 L 185 78 L 285 34 L 462 34"
                fill="none"
                stroke="#06b6d4"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <path
                d="M 185 78 L 285 78 L 462 78"
                fill="none"
                stroke="#10b981"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <path
                d="M 185 78 L 285 122 L 462 122"
                fill="none"
                stroke="#f59e0b"
                strokeWidth="2"
                strokeDasharray="6 5"
                strokeLinecap="round"
              />

              <rect
                x="14"
                y="56"
                width="74"
                height="44"
                rx="10"
                fill="#112438"
                stroke="#38bdf8"
                strokeWidth="1.5"
              />
              <text
                x="51"
                y="75"
                textAnchor="middle"
                fill="#e2e8f0"
                fontSize="10"
                fontWeight="600"
                fontFamily="Space Grotesk, sans-serif"
              >
                OLT-01
              </text>
              <text
                x="51"
                y="90"
                textAnchor="middle"
                fill="#67e8f9"
                fontSize="9"
                fontFamily="JetBrains Mono, monospace"
              >
                GPON
              </text>

              <rect
                x="156"
                y="60"
                width="60"
                height="36"
                rx="8"
                fill="#112438"
                stroke="#1e3a57"
                strokeWidth="1.5"
              />
              <text
                x="186"
                y="82"
                textAnchor="middle"
                fill="#cbd5e1"
                fontSize="10"
                fontWeight="600"
                fontFamily="JetBrains Mono, monospace"
              >
                GAB-N1
              </text>

              <circle cx="285" cy="34" r="6" fill="#06b6d4" />
              <circle cx="285" cy="78" r="6" fill="#10b981" />
              <circle cx="285" cy="122" r="6" fill="#f59e0b" />

              <rect
                x="356"
                y="18"
                width="148"
                height="32"
                rx="8"
                fill="#0e2233"
                stroke="#0891b2"
                strokeWidth="1"
              />
              <text
                x="368"
                y="38"
                fill="#e2e8f0"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
              >
                NAP-N01 · 3/8 libres
              </text>

              <rect
                x="356"
                y="62"
                width="148"
                height="32"
                rx="8"
                fill="#0d2622"
                stroke="#10b981"
                strokeWidth="1"
              />
              <text
                x="368"
                y="82"
                fill="#a7f3d0"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
              >
                -18.4 dBm · Óptimo
              </text>

              <rect
                x="356"
                y="106"
                width="148"
                height="32"
                rx="8"
                fill="#291d0e"
                stroke="#f59e0b"
                strokeWidth="1"
              />
              <text
                x="368"
                y="126"
                fill="#fde68a"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
              >
                Power fail · 3 ONUs
              </text>
            </svg>
          </div>
        </div>

        <div className="relative z-10 grid grid-cols-3 gap-4 border-t border-[#1a2e44] pt-6">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
              <Compass className="h-3.5 w-3.5 text-cyan-400" />
              <span>Factibilidad rápida</span>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-400">
              Puertos libres y ruta de cable drop por calle en segundos.
            </p>
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
              <Layers className="h-3.5 w-3.5 text-emerald-400" />
              <span>Diagrama de NAPs</span>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-400">
              Control visual de splitters 8/16P y lectura óptica en vivo.
            </p>
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
              <Activity className="h-3.5 w-3.5 text-amber-400" />
              <span>Alertas precisas</span>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-400">
              Distingue corte de fibra LOS frente a apagones eléctricos.
            </p>
          </div>
        </div>
      </section>

      <section className="relative flex flex-col justify-between bg-card px-6 py-8 sm:px-12 lg:px-14">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
              <Radio className="h-4 w-4" />
            </div>
            <div>
              <p className="font-display text-sm font-bold text-foreground">Visor FTTH</p>
              <p className="text-[11px] text-muted-foreground">Planta externa y monitoreo</p>
            </div>
          </div>
          <div className="ml-auto">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={toggleTheme}
              aria-label="Cambiar tema claro u oscuro"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5" />
                  <span>Modo campo</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5" />
                  <span>Modo NOC</span>
                </>
              )}
            </Button>
          </div>
        </div>

        <div className="mx-auto my-auto w-full max-w-sm py-10">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
              Inicia sesión
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Ingresa con tu cuenta de operador para acceder al mapa de tu ISP.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="login-email" className="text-xs font-semibold text-foreground">
                Correo electrónico
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="operador@tu-isp.com"
                  className="h-10 pl-9 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="login-password" className="text-xs font-semibold text-foreground">
                Contraseña
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Ingresa tu contraseña"
                  className="h-10 pl-9 pr-10 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-2.5 cursor-pointer rounded-md p-0.5 text-muted-foreground transition-colors hover:text-foreground"
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {errorMessage && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300">
                {errorMessage}
              </div>
            )}

            <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
              <LogIn className="h-4 w-4" />
              {isSubmitting ? 'Verificando acceso...' : 'Entrar a la consola'}
            </Button>
          </form>
        </div>

        <div className="flex items-center justify-between border-t border-border pt-4 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            Aislamiento estricto por tenant
          </span>
          <span className="font-mono">JWT · AES-256</span>
        </div>
      </section>
    </div>
  )
}
