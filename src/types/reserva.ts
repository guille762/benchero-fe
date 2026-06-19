import type { EspacioTipo } from './espacio'

export type ReservaEstado =
  | 'PENDIENTE'
  | 'PAGADA'
  | 'CANCELADA_PENDIENTE'
  | 'CANCELADA_PAGADA'

export interface JugadorExtraInfo {
  id: number
  nombre: string
  apellido: string
}

export interface ReservaResponse {
  id: number
  clienteJugadorId: number
  clienteJugadorNombre: string
  clienteJugadorApellido: string
  espacioId: number
  espacioNombre: string
  espacioTipo: EspacioTipo
  fechaReserva: string
  horaInicio: string  // "HH:MM:SS"
  horaFin: string     // "HH:MM:SS"
  estado: ReservaEstado
  jugadoresExtra: JugadorExtraInfo[]
  jugadoresAnotados: number | null
  jugadoresTotales: number
  fechaCreacion: string
  fechaModificacion: string
}

export interface HorarioDiaResponse {
  hora: string  // "HH:MM:SS"
  reservas: ReservaResponse[]
}

export interface ReservaRequest {
  clienteJugadorId: number
  espacioId: number
  fechaReserva: string   // "YYYY-MM-DD"
  horaInicio: string     // "HH:MM:SS"
  horaFin: string        // "HH:MM:SS"
  jugadoresExtra: string | null
  jugadoresAnotados: number | null
}

export interface ReservaJugadoresRequest {
  jugadoresAnotados: number
  jugadoresExtra: number[]  // lista de IDs de ClienteJugador
}
