import { apiClient } from '../api/apiClient'
import type { Configuracion } from '../types/configuracion'

export const configuracionService = {
  obtener:   ()                      => apiClient.get<Configuracion>('/api/configuracion'),
  modificar: (data: Configuracion)   => apiClient.patch<string>('/api/configuracion', data),
}
