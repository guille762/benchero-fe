import { useCallback, useEffect, useMemo, useState } from 'react'
import { CalendarSearch, Loader2 } from 'lucide-react'
import type { Espacio } from '../types/espacio'
import type { HorarioDiaResponse, ReservaResponse } from '../types/reserva'
import type { Configuracion } from '../types/configuracion'
import { espacioService } from '../services/espacioService'
import { reservaService } from '../services/reservaService'
import { configuracionService } from '../services/configuracionService'
import HorarioGrid from '../components/reservas/HorarioGrid'
import CrearReservaModal from '../components/reservas/CrearReservaModal'
import DetalleReservaModal from '../components/reservas/DetalleReservaModal'
import Toast, { type ToastType } from '../components/common/Toast'

export default function Reservas() {
  // ── Configuración (para validar jugadores mínimos) ───────────────────────────
  const [config, setConfig] = useState<Configuracion | null>(null)
  useEffect(() => { configuracionService.obtener().then(setConfig).catch(() => {}) }, [])

  // ── Espacios ────────────────────────────────────────────────────────────────
  const [espacios, setEspacios]               = useState<Espacio[]>([])
  const [espaciosLoading, setEspaciosLoading] = useState(true)
  const [espaciosError, setEspaciosError]     = useState<string | null>(null)

  useEffect(() => {
    espacioService.listar()
      .then(setEspacios)
      .catch(() => setEspaciosError('No se pudieron cargar los espacios.'))
      .finally(() => setEspaciosLoading(false))
  }, [])

  // ── Filtros ──────────────────────────────────────────────────────────────────
  const [selectedEspacioId, setSelectedEspacioId] = useState<number | null>(null)
  const [selectedDate, setSelectedDate]           = useState<string>('')

  // ── Horarios ─────────────────────────────────────────────────────────────────
  const [horarios, setHorarios]             = useState<HorarioDiaResponse[]>([])
  const [horariosLoading, setHorariosLoading] = useState(false)
  const [horariosError, setHorariosError]   = useState<string | null>(null)

  const fetchHorarios = useCallback(() => {
    if (!selectedEspacioId || !selectedDate) return
    setHorariosLoading(true)
    setHorariosError(null)
    reservaService.listarPorDia(selectedDate, selectedEspacioId)
      .then(data => { setHorarios(data); })
      .catch(() => setHorariosError('No se pudieron cargar las reservas.'))
      .finally(() => setHorariosLoading(false))
  }, [selectedEspacioId, selectedDate])

  useEffect(() => { fetchHorarios() }, [fetchHorarios])

  // Deduplica reservas que el backend repite en múltiples slots horarios
  const allReservas = useMemo<ReservaResponse[]>(() => {
    const map = new Map<number, ReservaResponse>()
    horarios.forEach(h => h.reservas.forEach(r => map.set(r.id, r)))
    return Array.from(map.values())
  }, [horarios])

  // ── Modales ───────────────────────────────────────────────────────────────────
  const [createSlot, setCreateSlot]         = useState<number | null>(null)
  const [detailReserva, setDetailReserva]   = useState<ReservaResponse | null>(null)

  const handleSlotClick    = (slotStart: number)        => setCreateSlot(slotStart)
  const handleReservaClick = (reserva: ReservaResponse) => setDetailReserva(reserva)

  const handleCreated = () => { setCreateSlot(null);    fetchHorarios() }
  const handleRefresh = () => { setDetailReserva(null); fetchHorarios() }

  // ── Toast ─────────────────────────────────────────────────────────────────────
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null)
  const showToast = useCallback((message: string, type: ToastType) => setToast({ message, type }), [])

  const puedeConsultar = !!selectedEspacioId && !!selectedDate

  return (
    <div className="max-w-3xl mx-auto flex flex-col gap-6">
      <h1 className="text-2xl font-bold text-gray-800">Reservas</h1>

      {/* ── Filtros ──────────────────────────────────────────────────────── */}
      <section className="bg-white border border-gray-200 rounded-2xl p-6 flex flex-col gap-5">
        <h2 className="text-base font-semibold text-gray-700">Hacer Reserva</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-gray-700">Espacio</label>
            {espaciosLoading ? (
              <div className="flex items-center gap-2 text-sm text-gray-400 h-10">
                <Loader2 size={14} className="animate-spin" /> Cargando espacios...
              </div>
            ) : espaciosError ? (
              <p className="text-sm text-red-500">{espaciosError}</p>
            ) : (
              <select
                value={selectedEspacioId ?? ''}
                onChange={e => setSelectedEspacioId(e.target.value ? Number(e.target.value) : null)}
                className="border border-gray-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition bg-white"
              >
                <option value="">Seleccioná un espacio</option>
                {espacios.map(esp => (
                  <option key={esp.id} value={esp.id}>{esp.nombre}</option>
                ))}
              </select>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-gray-700">Fecha</label>
            <input
              type="date"
              value={selectedDate}
              onChange={e => setSelectedDate(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
            />
          </div>
        </div>
      </section>

      {/* ── Resultado ────────────────────────────────────────────────────── */}
      {puedeConsultar && (
        <section className="flex flex-col gap-3">
          {horariosLoading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-gray-400">
              <Loader2 size={20} className="animate-spin" />
              <span className="text-sm">Cargando horarios...</span>
            </div>
          ) : horariosError ? (
            <div className="text-sm text-red-500 text-center py-8">{horariosError}</div>
          ) : (
            <>
              {/* Leyenda */}
              <div className="flex flex-wrap gap-2 text-xs">
                {([
                  ['bg-blue-100 text-blue-700',  'Pendiente'],
                  ['bg-green-100 text-green-700', 'Pagada'],
                  ['bg-amber-100 text-amber-700', 'Cancelada'],
                ] as [string, string][]).map(([cls, label]) => (
                  <span key={label} className={`px-2 py-0.5 rounded-full font-medium ${cls}`}>{label}</span>
                ))}
              </div>

              <HorarioGrid
                reservas={allReservas}
                selectedDate={selectedDate}
                config={config}
                onSlotClick={handleSlotClick}
                onReservaClick={handleReservaClick}
              />

              {allReservas.filter(r => r.estado === 'PENDIENTE' || r.estado === 'PAGADA').length === 0 && (
                <div className="flex flex-col items-center gap-2 py-10 text-gray-400">
                  <CalendarSearch size={36} strokeWidth={1.5} />
                  <p className="text-sm">No hay reservas para este día. Hacé click en un slot para crear una.</p>
                </div>
              )}
            </>
          )}
        </section>
      )}

      {/* ── Modal: Crear reserva ──────────────────────────────────────────── */}
      {createSlot !== null && selectedEspacioId !== null && (
        <CrearReservaModal
          key={`create-${createSlot}`}
          isOpen
          selectedDate={selectedDate}
          espacioId={selectedEspacioId}
          slotStartMinutes={createSlot}
          allReservas={allReservas}
          onClose={() => setCreateSlot(null)}
          onCreated={handleCreated}
          showToast={showToast}
        />
      )}

      {/* ── Modal: Detalle / acciones ─────────────────────────────────────── */}
      {detailReserva && (
        <DetalleReservaModal
          key={detailReserva.id}
          isOpen
          reserva={detailReserva}
          config={config}
          onClose={() => setDetailReserva(null)}
          onRefresh={handleRefresh}
          showToast={showToast}
        />
      )}

      {/* ── Toast ────────────────────────────────────────────────────────── */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  )
}
