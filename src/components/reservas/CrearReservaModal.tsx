import { useState, useMemo } from 'react'
import { X } from 'lucide-react'
import type { ClienteJugador } from '../../types/cliente'
import type { ReservaResponse } from '../../types/reserva'
import { reservaService } from '../../services/reservaService'
import ClienteSearchField from './ClienteSearchField'
import { formatMinutes, minutesToApiTime, parseTime } from '../../utils/timeUtils'
import type { ToastType } from '../common/Toast'

const ESTADOS_ACTIVOS = ['PENDIENTE', 'PAGADA']

interface Props {
  isOpen: boolean
  selectedDate: string
  espacioId: number
  slotStartMinutes: number
  allReservas: ReservaResponse[]
  onClose: () => void
  onCreated: () => void
  showToast: (msg: string, type: ToastType) => void
}

export default function CrearReservaModal({
  isOpen, selectedDate, espacioId, slotStartMinutes,
  allReservas, onClose, onCreated, showToast,
}: Props) {
  const [cliente, setCliente]                     = useState<ClienteJugador | null>(null)
  const [horaFinMinutes, setHoraFinMinutes]       = useState<number>(slotStartMinutes + 30)
  const [jugadoresAnotados, setJugadoresAnotados] = useState('')
  const [loading, setLoading]                     = useState(false)
  const [error, setError]                         = useState<string | null>(null)

  // Horarios de fin disponibles: desde slotStart+30 hasta la próxima reserva activa o 23:00
  const availableEndTimes = useMemo(() => {
    const activas = allReservas.filter(r => ESTADOS_ACTIVOS.includes(r.estado))
    const times: number[] = []
    for (let m = slotStartMinutes + 30; m <= 23 * 60; m += 30) {
      const bloqueado = activas.some(
        r => parseTime(r.horaInicio) >= slotStartMinutes && parseTime(r.horaInicio) < m
      )
      if (bloqueado) break
      times.push(m)
    }
    return times
  }, [slotStartMinutes, allReservas])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!cliente) { setError('Seleccioná un cliente.'); return }

    setLoading(true)
    try {
      await reservaService.crear({
        clienteJugadorId: cliente.id,
        espacioId,
        fechaReserva: selectedDate,
        horaInicio: minutesToApiTime(slotStartMinutes),
        horaFin: minutesToApiTime(horaFinMinutes),
        jugadoresExtra: null,
        jugadoresAnotados: jugadoresAnotados ? Number(jugadoresAnotados) : null,
      })
      showToast('Reserva creada exitosamente', 'success')
      onCreated()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear la reserva.')
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto">

        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-800">Nueva Reserva</h2>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-gray-100 text-gray-500 transition">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* Info fija */}
          <div className="bg-gray-50 rounded-xl px-4 py-3 text-sm text-gray-600 flex gap-6">
            <span><span className="font-medium">Fecha:</span> {selectedDate}</span>
            <span><span className="font-medium">Inicio:</span> {formatMinutes(slotStartMinutes)}</span>
          </div>

          {/* Hora de fin */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-gray-700">Hora de fin</label>
            <select
              value={horaFinMinutes}
              onChange={e => setHoraFinMinutes(Number(e.target.value))}
              className="border border-gray-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              {availableEndTimes.map(m => (
                <option key={m} value={m}>{formatMinutes(m)}</option>
              ))}
            </select>
          </div>

          {/* Cliente */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-gray-700">Cliente</label>
            <ClienteSearchField value={cliente} onChange={setCliente} />
          </div>

          {/* Jugadores anotados */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-gray-700">
              Jugadores anotados <span className="text-gray-400 font-normal">(opcional)</span>
            </label>
            <input
              type="number"
              min={1}
              value={jugadoresAnotados}
              onChange={e => setJugadoresAnotados(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {error && <p className="text-sm text-red-500">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold rounded-lg py-2.5 text-sm transition cursor-pointer"
          >
            {loading ? 'Creando...' : 'Crear Reserva'}
          </button>
        </form>
      </div>
    </div>
  )
}
