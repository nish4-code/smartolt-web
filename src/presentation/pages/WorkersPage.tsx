import * as React from 'react'
import {
  Edit3,
  Plus,
  ShieldAlert,
  UserCheck,
  UserX,
  X,
} from 'lucide-react'
import {
  formatUserRoleLabel,
  type CreateTenantUserPayload,
  type TenantUser,
  type UpdateTenantUserPayload,
} from '@/core/domain/outside-plant/models'
import { Badge } from '@/presentation/design-system/components/badge'
import { Button } from '@/presentation/design-system/components/button'
import { Input } from '@/presentation/design-system/components/input'

type WorkerRoleOption = 'IspAdmin' | 'NocOperator' | 'FieldTechnician' | 'SalesRep'

interface WorkersPageProps {
  isAdmin: boolean
  currentUserId: string
  users: TenantUser[]
  isLoading: boolean
  isSaving: boolean
  onCreateUser: (payload: CreateTenantUserPayload) => Promise<void>
  onUpdateUser: (userId: string, payload: UpdateTenantUserPayload) => Promise<void>
  onToggleUserActive: (userId: string, isActive: boolean) => Promise<void>
}

export function WorkersPage({
  isAdmin,
  currentUserId,
  users,
  isLoading,
  isSaving,
  onCreateUser,
  onUpdateUser,
  onToggleUserActive,
}: WorkersPageProps) {
  const [modalMode, setModalMode] = React.useState<'create' | 'edit' | null>(null)
  const [editingUser, setEditingUser] = React.useState<TenantUser | null>(null)

  const [fullName, setFullName] = React.useState('')
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [role, setRole] = React.useState<WorkerRoleOption>('FieldTechnician')

  if (!isAdmin) {
    return (
      <div className="w-full p-4 md:p-5">
        <div className="rounded-2xl border border-border bg-card p-8 text-center space-y-2">
          <ShieldAlert className="h-9 w-9 mx-auto text-amber-500" />
          <h2 className="text-base font-bold text-foreground">Acceso restringido</h2>
          <p className="text-xs text-muted-foreground">
            La gestión de trabajadores y roles del ISP está reservada para usuarios con rol{' '}
            <strong>Admin ISP</strong>.
          </p>
        </div>
      </div>
    )
  }

  const openCreateModal = () => {
    setEditingUser(null)
    setFullName('')
    setEmail('')
    setPassword('')
    setRole('FieldTechnician')
    setModalMode('create')
  }

  const openEditModal = (user: TenantUser) => {
    setEditingUser(user)
    setFullName(user.fullName)
    setEmail(user.email)
    setPassword('')
    setRole(
      (['IspAdmin', 'NocOperator', 'FieldTechnician', 'SalesRep'].includes(user.role)
        ? user.role
        : 'FieldTechnician') as WorkerRoleOption,
    )
    setModalMode('edit')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (modalMode === 'create') {
      await onCreateUser({
        fullName: fullName.trim(),
        email: email.trim(),
        password: password.trim(),
        role,
      })
      setModalMode(null)
      return
    }

    if (modalMode === 'edit' && editingUser) {
      await onUpdateUser(editingUser.id, {
        fullName: fullName.trim(),
        role,
        newPassword: password.trim() || null,
      })
      setModalMode(null)
    }
  }

  return (
    <div className="w-full p-4 md:p-5 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4">
        <div>
          <h2 className="text-sm font-bold text-foreground">
            Equipo del ISP ({users.length} trabajadores)
          </h2>
          <p className="text-xs text-muted-foreground">
            Administra accesos, roles y carga operativa de tickets asignados y resueltos.
          </p>
        </div>
        <Button size="sm" className="h-9 text-xs shrink-0" onClick={openCreateModal}>
          <Plus className="h-4 w-4 mr-1.5" />
          Nuevo trabajador
        </Button>
      </div>

      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="md:hidden divide-y divide-border">
          {isLoading && users.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              Cargando equipo del ISP...
            </div>
          ) : (
            users.map((worker) => {
              const isSelf = worker.id === currentUserId
              return (
                <div key={worker.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-foreground truncate">
                        {worker.fullName}
                        {isSelf && (
                          <span className="ml-1.5 text-[10px] font-normal text-primary">(Tú)</span>
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">{worker.email}</p>
                    </div>
                    <Badge variant={worker.isActive ? 'emerald' : 'secondary'}>
                      {worker.isActive ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <Badge variant="outline">{formatUserRoleLabel(worker.role)}</Badge>
                    <div className="flex items-center gap-3 text-[11px]">
                      <span className="text-muted-foreground">
                        Abiertos: <strong className="text-foreground">{worker.assignedOpenTicketsCount}</strong>
                      </span>
                      <span className="text-muted-foreground">
                        Resueltos:{' '}
                        <strong className="text-emerald-600 dark:text-emerald-400">
                          {worker.resolvedTicketsCount}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-9 text-xs"
                      onClick={() => openEditModal(worker)}
                    >
                      <Edit3 className="h-3.5 w-3.5 mr-1.5" />
                      Editar
                    </Button>
                    <Button
                      size="sm"
                      variant={worker.isActive ? 'ghost' : 'secondary'}
                      className="h-9 text-xs border border-border"
                      disabled={isSaving || (isSelf && worker.isActive)}
                      onClick={() => void onToggleUserActive(worker.id, !worker.isActive)}
                    >
                      {worker.isActive ? (
                        <>
                          <UserX className="h-3.5 w-3.5 mr-1.5 text-rose-500" />
                          Desactivar
                        </>
                      ) : (
                        <>
                          <UserCheck className="h-3.5 w-3.5 mr-1.5 text-emerald-500" />
                          Activar
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              )
            })
          )}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-muted/40 text-[11px] uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-semibold">Trabajador</th>
                <th className="px-4 py-3 font-semibold">Rol</th>
                <th className="px-4 py-3 font-semibold">Estado</th>
                <th className="px-4 py-3 font-semibold text-center">Tickets abiertos</th>
                <th className="px-4 py-3 font-semibold text-center">Tickets resueltos</th>
                <th className="px-4 py-3 font-semibold text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading && users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                    Cargando equipo del ISP...
                  </td>
                </tr>
              ) : (
                users.map((worker) => {
                  const isSelf = worker.id === currentUserId
                  return (
                    <tr key={worker.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-foreground">
                          {worker.fullName}
                          {isSelf && (
                            <span className="ml-2 text-[10px] font-normal text-primary">(Tú)</span>
                          )}
                        </p>
                        <p className="text-[11px] text-muted-foreground">{worker.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="outline">{formatUserRoleLabel(worker.role)}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={worker.isActive ? 'emerald' : 'secondary'}>
                          {worker.isActive ? 'Activo' : 'Inactivo'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-center font-semibold text-foreground">
                        {worker.assignedOpenTicketsCount}
                      </td>
                      <td className="px-4 py-3 text-center font-semibold text-emerald-600 dark:text-emerald-400">
                        {worker.resolvedTicketsCount}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2 text-[11px]"
                            onClick={() => openEditModal(worker)}
                          >
                            <Edit3 className="h-3.5 w-3.5 mr-1" />
                            Editar
                          </Button>
                          <Button
                            size="sm"
                            variant={worker.isActive ? 'ghost' : 'secondary'}
                            className="h-7 px-2 text-[11px]"
                            disabled={isSaving || (isSelf && worker.isActive)}
                            onClick={() => void onToggleUserActive(worker.id, !worker.isActive)}
                          >
                            {worker.isActive ? (
                              <>
                                <UserX className="h-3.5 w-3.5 mr-1 text-rose-500" />
                                Desactivar
                              </>
                            ) : (
                              <>
                                <UserCheck className="h-3.5 w-3.5 mr-1 text-emerald-500" />
                                Activar
                              </>
                            )}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]">
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="w-full max-w-md rounded-2xl border border-border bg-card shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <h3 className="text-sm font-bold text-foreground">
                {modalMode === 'create' ? 'Nuevo trabajador' : 'Editar trabajador'}
              </h3>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-8 w-8"
                onClick={() => setModalMode(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="p-4 space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-medium">Nombre completo</label>
                <Input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ej. Carlos Mendoza"
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Correo electrónico</label>
                <Input
                  type="email"
                  value={email}
                  disabled={modalMode === 'edit'}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tecnico@miisp.com"
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Rol</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as WorkerRoleOption)}
                  className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
                >
                  <option value="IspAdmin">Admin ISP</option>
                  <option value="NocOperator">NOC</option>
                  <option value="FieldTechnician">Técnico</option>
                  <option value="SalesRep">Vendedor</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">
                  {modalMode === 'create'
                    ? 'Contraseña inicial (mínimo 8 caracteres)'
                    : 'Nueva contraseña (opcional)'}
                </label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={modalMode === 'create' ? '••••••••' : 'Dejar vacío para mantener'}
                  required={modalMode === 'create'}
                  minLength={modalMode === 'create' ? 8 : undefined}
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-border px-4 py-3">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setModalMode(null)}
              >
                Cancelar
              </Button>
              <Button type="submit" size="sm" disabled={isSaving}>
                {isSaving
                  ? 'Guardando...'
                  : modalMode === 'create'
                    ? 'Crear trabajador'
                    : 'Guardar cambios'}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
