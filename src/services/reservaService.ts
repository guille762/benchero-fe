import { apiClient } from '../api/apiClient'
import type { HorarioDiaResponse, ReservaJugadoresRequest, ReservaRequest, ReservaResponse } from '../types/reserva'

export const reservaService = {
  listarPorDia: (fecha: string, espacioId: number) =>
    apiClient.get<HorarioDiaResponse[]>(`/api/reservas/dia?fecha=${fecha}&espacioId=${espacioId}`),

  crear: (data: ReservaRequest) =>
    apiClient.post<ReservaResponse>('/api/reservas', data),

  pagar: (id: number) =>
    apiClient.patch<ReservaResponse>(`/api/reservas/${id}/pagar`),

  cancelarPendiente: (id: number) =>
    apiClient.patch<ReservaResponse>(`/api/reservas/${id}/cancelar-pendiente`),

  cancelarPagada: (id: number) =>
    apiClient.patch<ReservaResponse>(`/api/reservas/${id}/cancelar-pagada`),

  modificarJugadores: (id: number, data: ReservaJugadoresRequest) =>
    apiClient.patch<ReservaResponse>(`/api/reservas/${id}/modificarJugadores`, data),
}
