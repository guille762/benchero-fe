export type ClienteJugadorEstado = 'ACTIVO' | 'SUSPENDIDO'

export interface ClienteJugadorRequest {
  nombre: string
  apellido: string
  telefono: string | null
  email: string | null
  contactarPorEmail: boolean
  contactarPorWhatsapp: boolean
}

export interface ClienteJugador {
  id: number
  nombre: string
  apellido: string
  telefono: string | null
  email: string | null
  estado: ClienteJugadorEstado
  contactarPorEmail: boolean
  contactarPorWhatsapp: boolean
  /** Calculado por el backend: contactarPorWhatsapp && telefono != null */
  isContactable: boolean
  fechaCreacion: string
  fechaModificacion: string
}

export interface PageResponse<T> {
  content: T[]
  totalElements: number
  totalPages: number
  size: number
  number: number
}
