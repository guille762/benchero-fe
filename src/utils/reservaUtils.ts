import type { Configuracion } from '../types/configuracion'
import type { ReservaResponse } from '../types/reserva'

/**
 * Devuelve true si la reserva no tiene suficientes jugadores para el tipo de espacio,
 * según la configuración del sistema.
 * Solo aplica para FUTBOL_5 y FUTBOL_11; el resto se ignora.
 */
export function hasInsufficientPlayers(
  reserva: ReservaResponse,
  config: Configuracion | null
): boolean {
  if (!config) return false
  // Las reservas canceladas no aplican
  if (reserva.estado === 'CANCELADA_PENDIENTE' || reserva.estado === 'CANCELADA_PAGADA') return false
  const total = reserva.jugadoresTotales ?? 0
  if (reserva.espacioTipo === 'FUTBOL_5'  && total < config.minimoFutbol5)  return true
  if (reserva.espacioTipo === 'FUTBOL_11' && total < config.minimoFutbol11) return true
  return false
}
