import { useState } from 'react'
import { X, Pencil, UserX, UserCheck, AlertTriangle } from 'lucide-react'
import type { ClienteJugador, ClienteJugadorRequest } from '../../types/cliente'
import { clienteService } from '../../services/clienteService'
import type { ToastType } from '../common/Toast'

// ── Tipos internos ────────────────────────────────────────────────────────────
type Mode = 'create' | 'view' | 'edit' | 'confirmSuspend'

interface Props {
  /** Si se pasa un cliente, el modal abre en modo 'view'. Si no, abre en modo 'create'. */
  cliente?: ClienteJugador
  onClose: () => void
  onSaved: () => void
  showToast: (msg: string, type: ToastType) => void
}

// ── Formulario vacío ──────────────────────────────────────────────────────────
const emptyForm = (): ClienteJugadorRequest => ({
  nombre: '',
  apellido: '',
  telefono: null,
  email: null,
  contactarPorEmail: false,
  contactarPorWhatsapp: false,
})

const fromCliente = (c: ClienteJugador): ClienteJugadorRequest => ({
  nombre: c.nombre,
  apellido: c.apellido,
  telefono: c.telefono,
  email: c.email,
  contactarPorEmail: c.contactarPorEmail,
  contactarPorWhatsapp: c.contactarPorWhatsapp,
})

// ── Componente ────────────────────────────────────────────────────────────────
export default function ClienteModal({ cliente, onClose, onSaved, showToast }: Props) {
  const [mode, setMode]       = useState<Mode>(cliente ? 'view' : 'create')
  const [form, setForm]       = useState<ClienteJugadorRequest>(
    cliente ? fromCliente(cliente) : emptyForm()
  )
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState<string | null>(null)

  // ── Helpers del formulario ────────────────────────────────────────────────
  const setField = <K extends keyof ClienteJugadorRequest>(
    key: K, value: ClienteJugadorRequest[K]
  ) => setForm(prev => ({ ...prev, [key]: value }))

  const openEdit = () => {
    setForm(fromCliente(cliente!))
    setError(null)
    setMode('edit')
  }

  // ── Acciones API ──────────────────────────────────────────────────────────
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await clienteService.crear(form)
      showToast('Cliente creado exitosamente', 'success')
      onSaved()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear el cliente.')
    } finally { setLoading(false) }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await clienteService.modificar(cliente!.id, form)
      showToast('Cliente modificado correctamente', 'success')
      onSaved()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al modificar el cliente.')
    } finally { setLoading(false) }
  }

  const handleSuspend = async () => {
    setError(null)
    setLoading(true)
    try {
      await clienteService.suspender(cliente!.id)
      showToast('Cliente suspendido', 'success')
      onSaved()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al suspender el cliente.')
      setMode('view')
    } finally { setLoading(false) }
  }

  const handleReactivate = async () => {
    setError(null)
    setLoading(true)
    try {
      await clienteService.reactivar(cliente!.id)
      showToast('Cliente reactivado', 'success')
      onSaved()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al reactivar el cliente.')
    } finally { setLoading(false) }
  }

  // ── Título del modal ──────────────────────────────────────────────────────
  const title = {
    create:        'Nuevo Cliente',
    view:          'Detalle del Cliente',
    edit:          'Modificar Cliente',
    confirmSuspend:'Suspender Cliente',
  }[mode]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6 flex flex-col gap-5 max-h-[90vh] overflow-y-auto">

        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-800">{title}</h2>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-gray-100 text-gray-500 transition">
            <X size={18} />
          </button>
        </div>

        {/* ── VIEW ─────────────────────────────────────────────────────────── */}
        {mode === 'view' && cliente && (
          <>
            {/* Badge de estado */}
            <span className={`self-start px-2.5 py-0.5 rounded-full text-xs font-medium
              ${cliente.estado === 'ACTIVO'
                ? 'bg-green-100 text-green-700'
                : 'bg-red-100 text-red-700'
              }`}
            >
              {cliente.estado === 'ACTIVO' ? 'Activo' : 'Suspendido'}
            </span>

            {/* Datos */}
            <div className="flex flex-col text-sm divide-y divide-gray-50">
              <InfoRow label="Nombre"   value={`${cliente.nombre} ${cliente.apellido}`} />
              {cliente.telefono && <InfoRow label="Teléfono" value={cliente.telefono} />}
              {cliente.email    && <InfoRow label="Email"    value={cliente.email} />}
              <InfoRow label="Contactar por email"     value={cliente.contactarPorEmail     ? 'Sí' : 'No'} />
              <InfoRow label="Contactar por WhatsApp" value={cliente.contactarPorWhatsapp ? 'Sí' : 'No'} />
              <InfoRow label="Alta" value={new Date(cliente.fechaCreacion).toLocaleDateString('es-AR')} />
            </div>

            {error && <p className="text-sm text-red-500">{error}</p>}

            {/* Acciones */}
            <div className="flex flex-col gap-2 pt-1">
              <button
                onClick={openEdit}
                className="flex items-center justify-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-lg py-2.5 text-sm transition cursor-pointer"
              >
                <Pencil size={16} /> Modificar
              </button>

              {cliente.estado === 'ACTIVO' ? (
                <button
                  onClick={() => { setError(null); setMode('confirmSuspend') }}
                  className="flex items-center justify-center gap-2 border border-red-300 hover:bg-red-50 text-red-600 font-medium rounded-lg py-2.5 text-sm transition cursor-pointer"
                >
                  <UserX size={16} /> Suspender
                </button>
              ) : (
                <button
                  onClick={handleReactivate}
                  disabled={loading}
                  className="flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 disabled:opacity-60 text-white font-medium rounded-lg py-2.5 text-sm transition cursor-pointer"
                >
                  <UserCheck size={16} /> Reactivar
                </button>
              )}
            </div>
          </>
        )}

        {/* ── CONFIRM SUSPEND ──────────────────────────────────────────────── */}
        {mode === 'confirmSuspend' && cliente && (
          <div className="flex flex-col gap-4">
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex flex-col gap-1.5">
              <div className="flex items-center gap-2 text-red-700 font-medium text-sm">
                <AlertTriangle size={16} />
                ¿Suspender a {cliente.nombre} {cliente.apellido}?
              </div>
              <p className="text-sm text-red-500">El cliente no podrá hacer reservas mientras esté suspendido.</p>
            </div>
            {error && <p className="text-sm text-red-500">{error}</p>}
            <div className="flex gap-2">
              <button
                onClick={() => setMode('view')}
                disabled={loading}
                className="flex-1 border border-gray-300 hover:bg-gray-50 text-gray-700 font-medium rounded-lg py-2.5 text-sm transition cursor-pointer"
              >
                Volver
              </button>
              <button
                onClick={handleSuspend}
                disabled={loading}
                className="flex-1 bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-medium rounded-lg py-2.5 text-sm transition cursor-pointer"
              >
                {loading ? 'Suspendiendo...' : 'Confirmar'}
              </button>
            </div>
          </div>
        )}

        {/* ── CREATE / EDIT FORM ────────────────────────────────────────────── */}
        {(mode === 'create' || mode === 'edit') && (
          <form onSubmit={mode === 'create' ? handleCreate : handleEdit} className="flex flex-col gap-4">

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-gray-700">Nombre <span className="text-red-400">*</span></label>
                <input
                  type="text"
                  value={form.nombre}
                  onChange={e => setField('nombre', e.target.value)}
                  required
                  className="border border-gray-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-gray-700">Apellido <span className="text-red-400">*</span></label>
                <input
                  type="text"
                  value={form.apellido}
                  onChange={e => setField('apellido', e.target.value)}
                  required
                  className="border border-gray-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-gray-700">
                Teléfono <span className="text-gray-400 font-normal">(opcional)</span>
              </label>
              <input
                type="tel"
                value={form.telefono ?? ''}
                onChange={e => setField('telefono', e.target.value || null)}
                className="border border-gray-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-gray-700">
                Email <span className="text-gray-400 font-normal">(opcional)</span>
              </label>
              <input
                type="email"
                value={form.email ?? ''}
                onChange={e => setField('email', e.target.value || null)}
                className="border border-gray-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
              />
            </div>

            <label className="flex items-center gap-3 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={form.contactarPorEmail}
                onChange={e => setField('contactarPorEmail', e.target.checked)}
                className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700">Contactar por email</span>
            </label>

            <label className="flex items-center gap-3 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={form.contactarPorWhatsapp}
                onChange={e => setField('contactarPorWhatsapp', e.target.checked)}
                className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700">Contactar por WhatsApp</span>
            </label>

            {error && <p className="text-sm text-red-500">{error}</p>}

            <div className="flex gap-2 pt-1">
              {mode === 'edit' && (
                <button
                  type="button"
                  onClick={() => setMode('view')}
                  className="flex-1 border border-gray-300 hover:bg-gray-50 text-gray-700 font-medium rounded-lg py-2.5 text-sm transition cursor-pointer"
                >
                  Volver
                </button>
              )}
              <button
                type="submit"
                disabled={loading}
                className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold rounded-lg py-2.5 text-sm transition cursor-pointer"
              >
                {loading
                  ? (mode === 'create' ? 'Creando...' : 'Guardando...')
                  : (mode === 'create' ? 'Crear cliente' : 'Guardar cambios')
                }
              </button>
            </div>
          </form>
        )}

      </div>
    </div>
  )
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-2">
      <span className="text-gray-500">{label}</span>
      <span className="font-medium text-gray-800 text-right ml-4 break-all">{value}</span>
    </div>
  )
}
