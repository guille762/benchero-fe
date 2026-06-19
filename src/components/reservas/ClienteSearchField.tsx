import { useState, useEffect, useRef } from 'react'
import { Search, Loader2 } from 'lucide-react'
import type { ClienteJugador } from '../../types/cliente'
import { clienteService } from '../../services/clienteService'

interface Props {
  value: ClienteJugador | null
  onChange: (cliente: ClienteJugador | null) => void
}

export default function ClienteSearchField({ value, onChange }: Props) {
  const [query, setQuery]               = useState(value ? `${value.nombre} ${value.apellido}` : '')
  const [results, setResults]           = useState<ClienteJugador[]>([])
  const [loading, setLoading]           = useState(false)
  const [showDropdown, setShowDropdown] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  // Cierra el dropdown al hacer click fuera
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowDropdown(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  // Búsqueda con debounce
  useEffect(() => {
    const selectedName = value ? `${value.nombre} ${value.apellido}` : ''
    if (!query || query === selectedName) {
      setResults([])
      setShowDropdown(false)
      return
    }
    const timer = setTimeout(() => {
      if (query.length < 2) return
      setLoading(true)
      clienteService.buscar(query)
        .then(page => {
          setResults(page.content)
          setShowDropdown(true)
        })
        .catch(() => setResults([]))
        .finally(() => setLoading(false))
    }, 300)
    return () => clearTimeout(timer)
  }, [query, value])

  const handleSelect = (cliente: ClienteJugador) => {
    onChange(cliente)
    setQuery(`${cliente.nombre} ${cliente.apellido}`)
    setShowDropdown(false)
    setResults([])
  }

  const handleChange = (val: string) => {
    setQuery(val)
    if (value) onChange(null) // deselecciona si el usuario edita
  }

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={e => handleChange(e.target.value)}
          placeholder="Buscar por nombre o apellido..."
          className="w-full border border-gray-300 rounded-lg pl-8 pr-8 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
        />
        {loading && (
          <Loader2 size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 animate-spin" />
        )}
      </div>

      {showDropdown && (
        <div className="absolute z-20 top-full mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
          {results.length > 0 ? (
            results.map(c => (
              <button
                key={c.id}
                type="button"
                onClick={() => handleSelect(c)}
                className="w-full text-left px-4 py-2.5 hover:bg-gray-50 transition flex flex-col border-b border-gray-50 last:border-b-0"
              >
                <span className="text-sm font-medium text-gray-800">
                  {c.nombre} {c.apellido}
                </span>
                {c.telefono && (
                  <span className="text-xs text-gray-400">{c.telefono}</span>
                )}
              </button>
            ))
          ) : (
            <div className="px-4 py-3 text-sm text-gray-400">
              No se encontraron clientes.
            </div>
          )}
        </div>
      )}
    </div>
  )
}
