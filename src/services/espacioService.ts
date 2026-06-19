import { apiClient } from '../api/apiClient'
import type { Espacio } from '../types/espacio'

export const espacioService = {
  listar: () => apiClient.get<Espacio[]>('/api/espacios'),
}
