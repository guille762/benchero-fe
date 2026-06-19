import { AlertTriangle } from 'lucide-react'
import type { ReservaEstado, ReservaResponse } from '../../types/reserva'
import type { Configuracion } from '../../types/configuracion'
import { formatMinutes, isSlotFuture, isReservaPast, parseTime } from '../../utils/timeUtils'
import { hasInsufficientPlayers } from '../../utils/reservaUtils'

const SLOT_START    = 7 * 60
const SLOT_END      = 23 * 60
const SLOT_DURATION = 30

// Los estados cancelados se muestran como slots libres
const ESTADOS_ACTIVOS: ReservaEstado[] = ['PENDIENTE', 'PAGADA']

const ESTADO_STYLES: Record<ReservaEstado, { bg: string; border: string; badge: string }> = {
  PENDIENTE:           { bg: 'bg-blue-50',  border: 'border-l-blue-400',  badge: 'bg-blue-100 text-blue-700' },
  PAGADA:              { bg: 'bg-green-50', border: 'border-l-green-400', badge: 'bg-green-100 text-green-700' },
  CANCELADA_PENDIENTE: { bg: '',            border: '',                    badge: '' },
  CANCELADA_PAGADA:    { bg: '',            border: '',                    badge: '' },
}

const ESTADO_LABEL: Record<ReservaEstado, string> = {
  PENDIENTE:           'Pendiente',
  PAGADA:              'Pagada',
  CANCELADA_PENDIENTE: 'Cancelada',
  CANCELADA_PAGADA:    'Cancelada (pagada)',
}

// Estilo para reservas que ya ocurrieron
const PAST_STYLE = { bg: 'bg-gray-50', border: 'border-l-gray-300', badge: 'bg-gray-100 text-gray-500' }

function findReservation(slotStart: number, slotEnd: number, reservas: ReservaResponse[]): ReservaResponse | undefined {
  return reservas.find(r => parseTime(r.horaInicio) < slotEnd && parseTime(r.horaFin) > slotStart)
}

interface Props {
  reservas: ReservaResponse[]
  selectedDate: string
  config: Configuracion | null
  onSlotClick: (slotStartMinutes: number) => void
  onReservaClick: (reserva: ReservaResponse) => void
}

export default function HorarioGrid({ reservas, selectedDate, config, onSlotClick, onReservaClick }: Props) {
  const activeReservas = reservas.filter(r => ESTADOS_ACTIVOS.includes(r.estado))

  const slots: number[] = []
  for (let m = SLOT_START; m < SLOT_END; m += SLOT_DURATION) slots.push(m)

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden bg-white">
      {slots.map((slotStart, i) => {
        const slotEnd        = slotStart + SLOT_DURATION
        const prevSlotStart  = slotStart - SLOT_DURATION

        const reservation     = findReservation(slotStart, slotEnd, activeReservas)
        const prevReservation = i > 0 ? findReservation(prevSlotStart, slotStart, activeReservas) : undefined

        const isFirst   = !!reservation && reservation.id !== prevReservation?.id
        const isFuture  = isSlotFuture(slotStart, selectedDate)
        const isPast    = reservation ? isReservaPast(reservation.fechaReserva, reservation.horaFin) : false
        const hasWarning = isFirst && reservation ? hasInsufficientPlayers(reservation, config) : false

        const styles = reservation
          ? (isPast ? PAST_STYLE : ESTADO_STYLES[reservation.estado])
          : null

        const isClickableFree = !reservation && isFuture

        return (
          <div
            key={slotStart}
            onClick={() => {
              if (reservation)   onReservaClick(reservation)
              else if (isFuture) onSlotClick(slotStart)
            }}
            className={`
              flex items-stretch min-h-12 border-b border-gray-100 last:border-b-0
              border-l-4 transition-colors
              ${styles ? `${styles.bg} ${styles.border}` : 'bg-white border-l-transparent'}
              ${reservation      ? `cursor-pointer hover:brightness-95 ${isPast ? 'opacity-60' : ''}` : ''}
              ${isClickableFree  ? 'cursor-pointer hover:bg-blue-50/40' : ''}
              ${!reservation && !isFuture ? 'opacity-50' : ''}
            `}
          >
            {/* Hora */}
            <div className="w-28 shrink-0 flex items-center px-3 border-r border-gray-100">
              <span className="text-xs font-mono text-gray-400">
                {formatMinutes(slotStart)} – {formatMinutes(slotEnd)}
              </span>
            </div>

            {/* Contenido */}
            <div className="flex-1 flex items-center px-4 py-1.5">
              {reservation ? (
                isFirst ? (
                  <div className="flex items-center gap-2 w-full flex-wrap">
                    <span className="text-sm font-medium text-gray-800">
                      {reservation.clienteJugadorNombre} {reservation.clienteJugadorApellido}
                    </span>
                    <span className="text-xs text-gray-500">
                      {reservation.horaInicio.slice(0, 5)} – {reservation.horaFin.slice(0, 5)}
                    </span>
                    {hasWarning && (
                      <span
                        title="Esta reserva no tiene los suficientes jugadores para el espacio"
                        className="cursor-help"
                      >
                        <AlertTriangle size={14} className="text-amber-500 shrink-0" />
                      </span>
                    )}
                    <span className={`ml-auto text-xs px-2 py-0.5 rounded-full font-medium ${styles!.badge}`}>
                      {ESTADO_LABEL[reservation.estado]}
                    </span>
                  </div>
                ) : (
                  <span className="text-xs text-gray-400 italic">
                    {reservation.clienteJugadorNombre} {reservation.clienteJugadorApellido}
                  </span>
                )
              ) : isFuture ? (
                <span className="text-xs text-gray-300">+ Agregar reserva</span>
              ) : null}
            </div>
          </div>
        )
      })}
    </div>
  )
}
