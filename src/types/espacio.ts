export type EspacioTipo = 'FUTBOL_5' | 'FUTBOL_11' | 'TENIS_POLVO' | 'TENIS_CEMENTO' | 'MULTIUSO'

export type EspacioEstado = 'DISPONIBLE' | 'EN_USO' | 'EN_REPARACION'

export interface Espacio {
  id: number
  nombre: string
  descripcion: string
  tipo: EspacioTipo
  estado: EspacioEstado
  fechaCreacion: string
}
