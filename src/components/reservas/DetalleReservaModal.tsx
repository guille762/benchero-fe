import { useState, useEffect, useRef } from 'react'
import { X, CreditCard, XCircle, Pencil, AlertTriangle, Search, Loader2, UserMinus } from 'lucide-react'
import type { JugadorExtraInfo, ReservaResponse } from '../../types/reserva'
import type { ClienteJugador } from '../../types/cliente'
import type { Configuracion } from '../../types/configuracion'
import { reservaService } from '../../services/reservaService'
import { clienteService } from '../../services/clienteService'
import { isReservaPast } from '../../utils/timeUtils'
import { hasInsufficientPlayers } from '../../utils/reservaUtils'
import WhatsAppIcon from '../common/WhatsAppIcon'
import { buildWhatsAppUrl, waMsgReserva } from '../../utils/whatsappUtils'
import type { ToastType } from '../common/Toast'

/** JugadorExtraInfo extendido con datos de contacto para mostrar el botón de WA. */
type EditableJugador = JugadorExtraInfo & {
  telefono?: string | null
  contactarPorWhatsapp?: boolean
}

type Mode = 'view' | 'edit' | 'confirmPay' | 'confirmCancel'

const ESTADO_LABEL: Record<string, string> = {
  PENDIENTE:           'Pendiente',
  PAGADA:              'Pagada',
  CANCELADA_PENDIENTE: 'Cancelada',
  CANCELADA_PAGADA:    'Cancelada (pagada)',
}
const ESTADO_BADGE: Record<string, string> = {
  PENDIENTE:           'bg-blue-100 text-blue-700',
  PAGADA:              'bg-green-100 text-green-700',
  CANCELADA_PENDIENTE: 'bg-amber-100 text-amber-700',
  CANCELADA_PAGADA:    'bg-red-100 text-red-700',
}

interface Props {
  isOpen: boolean
  reserva: ReservaResponse
  config: Configuracion | null
  onClose: () => void
  onRefresh: () => void
  showToast: (msg: string, type: ToastType) => void
}

export default function DetalleReservaModal({
  isOpen, reserva, config, onClose, onRefresh, showToast,
}: Props) {
  const [mode, setMode]       = useState<Mode>('view')
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState<string | null>(null)

  // ── Estado derivado ──────────────────────────────────────────────────────────
  const isPast      = isReservaPast(reserva.fechaReserva, reserva.horaFin)
  const isPendiente = reserva.estado === 'PENDIENTE'
  const isPagada    = reserva.estado === 'PAGADA'
  // Solo se puede modificar/cancelar si la reserva es activa Y no ocurrió todavía
  const canModify   = (isPendiente || isPagada) && !isPast
  const canCancel   = (isPendiente || isPagada) && !isPast
  const showWarning = hasInsufficientPlayers(reserva, config)

  // ── Estado del formulario de edición ────────────────────────────────────────
  const [editJugadoresAnotados, setEditJugadoresAnotados] = useState(
    reserva.jugadoresAnotados?.toString() ?? ''
  )
  const [editJugadoresExtra, setEditJugadoresExtra] = useState<EditableJugador[]>([])

  // Búsqueda de jugadores extra (inline)
  const [jugadorQuery, setJugadorQuery]               = useState('')
  const [jugadorResults, setJugadorResults]           = useState<ClienteJugador[]>([])
  const [jugadorLoading, setJugadorLoading]           = useState(false)
  const [showJugadorDropdown, setShowJugadorDropdown] = useState(false)
  const searchRef = useRef<HTMLDivElement>(null)

  // Cierra el dropdown al hacer click fuera
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowJugadorDropdown(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  // Búsqueda debounced de jugadores extra
  useEffect(() => {
    if (!jugadorQuery || jugadorQuery.length < 2) {
      setJugadorResults([])
      setShowJugadorDropdown(false)
      return
    }
    const timer = setTimeout(() => {
      setJugadorLoading(true)
      clienteService.buscar(jugadorQuery, 0, 8)
        .then(page => {
          // Excluir ya seleccionados y el cliente principal de la reserva
          const filtered = page.content.filter(c =>
            c.id !== reserva.clienteJugadorId &&
            !editJugadoresExtra.some(e => e.id === c.id)
          )
          setJugadorResults(filtered)
          setShowJugadorDropdown(true)
        })
        .finally(() => setJugadorLoading(false))
    }, 300)
    return () => clearTimeout(timer)
  }, [jugadorQuery, editJugadoresExtra, reserva.clienteJugadorId])

  const addJugador = (cliente: ClienteJugador) => {
    setEditJugadoresExtra(prev => [
      ...prev,
      {
        id: cliente.id,
        nombre: cliente.nombre,
        apellido: cliente.apellido,
        telefono: cliente.telefono,
        isContactable: cliente.isContactable,
      },
    ])
    setJugadorQuery('')
    setJugadorResults([])
    setShowJugadorDropdown(false)
  }

  const removeJugador = (id: number) => {
    setEditJugadoresExtra(prev => prev.filter(c => c.id !== id))
  }

  // ── Abrir modo edición ────────────────────────────────────────────────────────
  const openEdit = () => {
    setEditJugadoresAnotados(reserva.jugadoresAnotados?.toString() ?? '')
    // Pre-poblamos con los jugadores extra que ya tiene la reserva
    setEditJugadoresExtra(reserva.jugadoresExtra ?? [])
    setJugadorQuery('')
    setError(null)
    setMode('edit')
  }

  // ── Acciones API ──────────────────────────────────────────────────────────────
  const handlePagar = async () => {
    setLoading(true); setError(null)
    try {
      await reservaService.pagar(reserva.id)
      showToast('Reserva marcada como pagada', 'success')
      onRefresh(); onClose()
    } catch { setError('Error al registrar el pago.') }
    finally { setLoading(false) }
  }

  const handleConfirmCancel = async () => {
    setLoading(true); setError(null)
    try {
      if (isPagada) await reservaService.cancelarPagada(reserva.id)
      else          await reservaService.cancelarPendiente(reserva.id)
      showToast('Reserva cancelada', 'success')
      onRefresh(); onClose()
    } catch { setError('Error al cancelar la reserva.') }
    finally { setLoading(false) }
  }

  const handleGuardar = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await reservaService.modificarJugadores(reserva.id, {
        jugadoresAnotados: editJugadoresAnotados ? Number(editJugadoresAnotados) : 0,
        jugadoresExtra: editJugadoresExtra.map(c => c.id),
      })
      showToast('Reserva modificada', 'success')
      onRefresh(); onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al modificar la reserva.')
    } finally { setLoading(false) }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto">

        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-800">
            {mode === 'view'          && 'Detalle de Reserva'}
            {mode === 'edit'          && 'Modificar Jugadores'}
            {mode === 'confirmPay'    && 'Confirmar Pago'}
            {mode === 'confirmCancel' && 'Cancelar Reserva'}
          </h2>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-gray-100 text-gray-500 transition">
            <X size={18} />
          </button>
        </div>

        {/* ── VIEW ─────────────────────────────────────────────────────────── */}
        {mode === 'view' && (
          <>
            <span className={`self-start px-2.5 py-0.5 rounded-full text-xs font-medium ${ESTADO_BADGE[reserva.estado]}`}>
              {ESTADO_LABEL[reserva.estado]}
            </span>

            <div className="flex flex-col text-sm divide-y divide-gray-50">
              <InfoRow label="Cliente"  value={`${reserva.clienteJugadorNombre} ${reserva.clienteJugadorApellido}`} />
              <InfoRow label="Espacio"  value={reserva.espacioNombre} />
              <InfoRow label="Fecha"    value={reserva.fechaReserva} />
              <InfoRow label="Horario"  value={`${reserva.horaInicio.slice(0, 5)} – ${reserva.horaFin.slice(0, 5)}`} />
              {reserva.jugadoresAnotados != null &&
                <InfoRow label="Jugadores anotados" value={String(reserva.jugadoresAnotados)} />}
              {reserva.jugadoresExtra && reserva.jugadoresExtra.length > 0 && (
                <div className="py-2 flex flex-col gap-1">
                  <span className="text-gray-500">Jugadores extra</span>
                  {reserva.jugadoresExtra.map(j => (
                    <span key={j.id} className="text-gray-800 font-medium ml-2 text-sm">
                      • {j.nombre} {j.apellido}
                    </span>
                  ))}
                </div>
              )}
              <InfoRow label="Jugadores totales" value={String(reserva.jugadoresTotales)} />
            </div>

            {showWarning && (
              <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-700">
                <AlertTriangle size={16} className="shrink-0" />
                Esta reserva no tiene los suficientes jugadores para el espacio.
              </div>
            )}

            {isPast && (
              <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-500">
                <AlertTriangle size={16} className="shrink-0" />
                Esta reserva ya ocurrió. No se puede modificar ni cancelar.
              </div>
            )}

            {error && <p className="text-sm text-red-500">{error}</p>}

            <div className="flex flex-col gap-2 pt-1">
              {isPendiente && (
                <button
                  onClick={() => { setError(null); setMode('confirmPay') }}
                  className="flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg py-2.5 text-sm transition cursor-pointer"
                >
                  <CreditCard size={16} /> Marcar como pagada
                </button>
              )}
              {canModify && (
                <button
                  onClick={openEdit}
                  className="flex items-center justify-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-lg py-2.5 text-sm transition cursor-pointer"
                >
                  <Pencil size={16} /> Modificar jugadores
                </button>
              )}
              {canCancel && (
                <button
                  onClick={() => { setError(null); setMode('confirmCancel') }}
                  className="flex items-center justify-center gap-2 border border-red-300 hover:bg-red-50 text-red-600 font-medium rounded-lg py-2.5 text-sm transition cursor-pointer"
                >
                  <XCircle size={16} /> Cancelar reserva
                </button>
              )}
            </div>
          </>
        )}

        {/* ── CONFIRM PAY ──────────────────────────────────────────────────── */}
        {mode === 'confirmPay' && (
          <div className="flex flex-col gap-4">
            <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex flex-col gap-1.5">
              <div className="flex items-center gap-2 text-green-700 font-medium text-sm">
                <CreditCard size={16} />
                ¿Confirmar pago de la reserva?
              </div>
              <p className="text-sm text-green-700">
                {reserva.clienteJugadorNombre} {reserva.clienteJugadorApellido}
                {' · '}{reserva.fechaReserva}
                {' · '}{reserva.horaInicio.slice(0, 5)} – {reserva.horaFin.slice(0, 5)}
              </p>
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
                onClick={handlePagar}
                disabled={loading}
                className="flex-1 bg-green-600 hover:bg-green-700 disabled:opacity-60 text-white font-medium rounded-lg py-2.5 text-sm transition cursor-pointer"
              >
                {loading ? 'Registrando...' : 'Confirmar pago'}
              </button>
            </div>
          </div>
        )}

        {/* ── CONFIRM CANCEL ───────────────────────────────────────────────── */}
        {mode === 'confirmCancel' && (
          <div className="flex flex-col gap-4">
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex flex-col gap-1.5">
              <div className="flex items-center gap-2 text-red-700 font-medium text-sm">
                <AlertTriangle size={16} />
                ¿Confirmar cancelación?
              </div>
              {isPagada && (
                <p className="text-sm text-red-600">
                  Esta reserva ya fue pagada. El reembolso deberá gestionarse por separado.
                </p>
              )}
              <p className="text-sm text-red-500">Esta acción no se puede deshacer.</p>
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
                onClick={handleConfirmCancel}
                disabled={loading}
                className="flex-1 bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-medium rounded-lg py-2.5 text-sm transition cursor-pointer"
              >
                {loading ? 'Cancelando...' : 'Confirmar cancelación'}
              </button>
            </div>
          </div>
        )}

        {/* ── EDIT ─────────────────────────────────────────────────────────── */}
        {mode === 'edit' && (
          <form onSubmit={handleGuardar} className="flex flex-col gap-4">

            {/* Info de la reserva (no editable) */}
            <div className="bg-gray-50 rounded-xl px-4 py-3 text-sm text-gray-600 flex flex-col gap-1">
              <span><span className="font-medium">Cliente:</span> {reserva.clienteJugadorNombre} {reserva.clienteJugadorApellido}</span>
              <span><span className="font-medium">Horario:</span> {reserva.horaInicio.slice(0,5)} – {reserva.horaFin.slice(0,5)}</span>
            </div>

            {/* Jugadores anotados */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-gray-700">
                Jugadores anotados por el cliente principal
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  min={0}
                  value={editJugadoresAnotados}
                  onChange={e => setEditJugadoresAnotados(e.target.value)}
                  className="w-24 border border-gray-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-400">jugadores</span>
              </div>
            </div>

            {/* Jugadores extra */}
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-gray-700">
                Clientes jugadores extra
                <span className="text-gray-400 font-normal ml-1">(opcional)</span>
              </label>

              {/* Chips de seleccionados */}
              {editJugadoresExtra.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {editJugadoresExtra.map(c => (
                    <span
                      key={c.id}
                      className="flex items-center gap-1.5 bg-blue-50 text-blue-700 text-xs font-medium px-2.5 py-1 rounded-full"
                    >
                      {c.nombre} {c.apellido}
                      {c.contactarPorWhatsapp && c.telefono && (
                        <a
                          href={buildWhatsAppUrl(
                            c.telefono,
                            waMsgReserva(reserva.fechaReserva, reserva.horaInicio, reserva.horaFin)
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Contactar por WhatsApp"
                          className="text-green-500 hover:text-green-600 transition"
                          onClick={e => e.stopPropagation()}
                        >
                          <WhatsAppIcon size={12} />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => removeJugador(c.id)}
                        className="hover:text-blue-900 transition"
                      >
                        <UserMinus size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {/* Buscador */}
              <div ref={searchRef} className="relative">
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                  <input
                    type="text"
                    value={jugadorQuery}
                    onChange={e => setJugadorQuery(e.target.value)}
                    placeholder="Buscar cliente para agregar..."
                    className="w-full border border-gray-300 rounded-lg pl-8 pr-8 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  />
                  {jugadorLoading && (
                    <Loader2 size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 animate-spin" />
                  )}
                </div>

                {showJugadorDropdown && (
                  <div className="absolute z-20 top-full mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-lg max-h-44 overflow-y-auto">
                    {jugadorResults.length > 0 ? (
                      jugadorResults.map(c => (
                        <div
                          key={c.id}
                          className="flex items-center border-b border-gray-50 last:border-b-0"
                        >
                          {/* Área de selección */}
                          <button
                            type="button"
                            onClick={() => addJugador(c)}
                            className="flex-1 text-left px-4 py-2.5 hover:bg-gray-50 transition flex flex-col"
                          >
                            <span className="text-sm font-medium text-gray-800">{c.nombre} {c.apellido}</span>
                            {c.telefono && <span className="text-xs text-gray-400">{c.telefono}</span>}
                          </button>
                          {/* Botón WhatsApp */}
                          {c.contactarPorWhatsapp && c.telefono && (
                            <a
                              href={buildWhatsAppUrl(
                                c.telefono,
                                waMsgReserva(reserva.fechaReserva, reserva.horaInicio, reserva.horaFin)
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Contactar por WhatsApp"
                              className="px-3 py-2.5 text-green-500 hover:text-green-600 hover:bg-green-50 transition rounded-r-xl shrink-0"
                              onClick={e => e.stopPropagation()}
                            >
                              <WhatsAppIcon size={16} />
                            </a>
                          )}
                        </div>
                      ))
                    ) : (
                      <div className="px-4 py-3 text-sm text-gray-400">No se encontraron clientes.</div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {error && <p className="text-sm text-red-500">{error}</p>}

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setMode('view')}
                className="flex-1 border border-gray-300 hover:bg-gray-50 text-gray-700 font-medium rounded-lg py-2.5 text-sm transition cursor-pointer"
              >
                Volver
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-medium rounded-lg py-2.5 text-sm transition cursor-pointer"
              >
                {loading ? 'Guardando...' : 'Guardar cambios'}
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
      <span className="font-medium text-gray-800 text-right ml-4">{value}</span>
    </div>
  )
}
