/** Convierte "HH:MM:SS" o "HH:MM" a minutos totales desde medianoche */
export function parseTime(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

/** Convierte minutos totales a "HH:MM" */
export function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60).toString().padStart(2, '0')
  const m = (minutes % 60).toString().padStart(2, '0')
  return `${h}:${m}`
}

/** Convierte minutos totales a "HH:MM:00" (formato esperado por el backend) */
export function minutesToApiTime(minutes: number): string {
  return formatMinutes(minutes) + ':00'
}

/** Devuelve la fecha local del sistema en formato "YYYY-MM-DD" (sin conversión a UTC). */
function localDateStr(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/**
 * Devuelve true si el slot indicado (fecha + hora de inicio) es posterior al momento actual.
 * selectedDate: "YYYY-MM-DD"
 */
export function isSlotFuture(slotStartMinutes: number, selectedDate: string): boolean {
  const now = new Date()
  const todayStr = localDateStr(now)
  if (selectedDate > todayStr) return true
  if (selectedDate < todayStr) return false
  // mismo día: comparar minutos
  return slotStartMinutes > now.getHours() * 60 + now.getMinutes()
}

/**
 * Devuelve true si la reserva ya finalizó (fecha+horaFin anterior al momento actual).
 * fechaReserva: "YYYY-MM-DD"  horaFin: "HH:MM:SS"
 */
export function isReservaPast(fechaReserva: string, horaFin: string): boolean {
  const now = new Date()
  const todayStr = localDateStr(now)
  if (fechaReserva < todayStr) return true
  if (fechaReserva > todayStr) return false
  return parseTime(horaFin) <= now.getHours() * 60 + now.getMinutes()
}
