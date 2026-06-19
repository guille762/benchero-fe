import { apiClient } from '../api/apiClient'
import type { ClienteJugador, ClienteJugadorRequest, PageResponse } from '../types/cliente'

export const clienteService = {
  buscar: (searchText: string, page = 0, size = 20) =>
    apiClient.get<PageResponse<ClienteJugador>>(
      `/api/clientes-jugadores?searchText=${encodeURIComponent(searchText)}&page=${page}&size=${size}`
    ),

  obtener: (id: number) =>
    apiClient.get<ClienteJugador>(`/api/clientes-jugadores/${id}`),

  crear: (data: ClienteJugadorRequest) =>
    apiClient.post<ClienteJugador>('/api/clientes-jugadores', data),

  modificar: (id: number, data: ClienteJugadorRequest) =>
    apiClient.put<ClienteJugador>(`/api/clientes-jugadores/${id}`, data),

  suspender: (id: number) =>
    apiClient.patch<ClienteJugador>(`/api/clientes-jugadores/${id}/suspender`),

  reactivar: (id: number) =>
    apiClient.patch<ClienteJugador>(`/api/clientes-jugadores/${id}/reactivar`),
}
