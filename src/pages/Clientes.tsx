import { useCallback, useEffect, useState } from 'react'
import { Search, UserPlus, Loader2, Phone, Mail, UserX } from 'lucide-react'
import type { ClienteJugador } from '../types/cliente'
import { clienteService } from '../services/clienteService'
import ClienteModal from '../components/clientes/ClienteModal'
import Toast, { type ToastType } from '../components/common/Toast'
import WhatsAppIcon from '../components/common/WhatsAppIcon'
import { buildWhatsAppUrl, WA_MSG_CLIENTES } from '../utils/whatsappUtils'

const PAGE_SIZE = 20

export default function Clientes() {
  // ── Búsqueda y lista ──────────────────────────────────────────────────────
  const [query, setQuery]         = useState('')
  const [clientes, setClientes]   = useState<ClienteJugador[]>([])
  const [totalPages, setTotalPages] = useState(0)
  const [currentPage, setCurrentPage] = useState(0)
  const [loading, setLoading]     = useState(false)
  const [error, setError]         = useState<string | null>(null)

  const fetchClientes = useCallback((searchText: string, page: number) => {
    setLoading(true)
    setError(null)
    clienteService.buscar(searchText, page, PAGE_SIZE)
      .then(data => {
        setClientes(data.content)
        setTotalPages(data.totalPages)
        setCurrentPage(data.number)
      })
      .catch(() => setError('No se pudieron cargar los clientes.'))
      .finally(() => setLoading(false))
  }, [])

  // Carga inicial
  useEffect(() => { fetchClientes('', 0) }, [fetchClientes])

  // Búsqueda con debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchClientes(query, 0)
    }, 350)
    return () => clearTimeout(timer)
  }, [query, fetchClientes])

  // ── Modal ─────────────────────────────────────────────────────────────────
  type ModalState = { type: 'create' } | { type: 'detail'; cliente: ClienteJugador } | null
  const [modal, setModal] = useState<ModalState>(null)

  const handleSaved = () => {
    setModal(null)
    fetchClientes(query, currentPage)
  }

  // ── Toast ─────────────────────────────────────────────────────────────────
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null)
  const showToast = useCallback((message: string, type: ToastType) => setToast({ message, type }), [])

  return (
    <div className="max-w-3xl mx-auto flex flex-col gap-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800">Clientes</h1>
        <button
          onClick={() => setModal({ type: 'create' })}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl px-4 py-2.5 text-sm transition cursor-pointer"
        >
          <UserPlus size={16} />
          Agregar cliente
        </button>
      </div>

      {/* Buscador */}
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Buscar por nombre, apellido, email o teléfono..."
          className="w-full border border-gray-300 rounded-xl pl-9 pr-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition bg-white"
        />
      </div>

      {/* Lista */}
      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-gray-400">
          <Loader2 size={20} className="animate-spin" />
          <span className="text-sm">Cargando clientes...</span>
        </div>
      ) : error ? (
        <p className="text-sm text-red-500 text-center py-8">{error}</p>
      ) : clientes.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-16 text-gray-400">
          <UserX size={36} strokeWidth={1.5} />
          <p className="text-sm">
            {query ? 'No se encontraron clientes con ese criterio.' : 'Todavía no hay clientes registrados.'}
          </p>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            {clientes.map(cliente => (
              // Usamos div en lugar de button para poder anidar el <a> de WhatsApp
              <div
                key={cliente.id}
                onClick={() => setModal({ type: 'detail', cliente })}
                className="w-full text-left bg-white border border-gray-200 rounded-xl px-5 py-4 hover:border-blue-300 hover:shadow-sm transition flex items-center gap-4 cursor-pointer"
              >
                {/* Avatar inicial */}
                <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 font-semibold text-sm flex items-center justify-center shrink-0">
                  {cliente.nombre[0]}{cliente.apellido[0]}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-gray-800 text-sm">
                      {cliente.nombre} {cliente.apellido}
                    </span>
                    {cliente.estado === 'SUSPENDIDO' && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-600">
                        Suspendido
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-4 mt-0.5 flex-wrap">
                    {cliente.telefono && (
                      <span className="flex items-center gap-1.5 text-xs text-gray-400">
                        <Phone size={11} />
                        {cliente.telefono}
                        {cliente.contactarPorWhatsapp && (
                          <a
                            href={buildWhatsAppUrl(cliente.telefono, WA_MSG_CLIENTES)}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={e => e.stopPropagation()}
                            title="Contactar por WhatsApp"
                            className="text-green-500 hover:text-green-600 transition"
                          >
                            <WhatsAppIcon size={12} />
                          </a>
                        )}
                      </span>
                    )}
                    {cliente.email && (
                      <span className="flex items-center gap-1 text-xs text-gray-400">
                        <Mail size={11} /> {cliente.email}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Paginación */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <button
                onClick={() => fetchClientes(query, currentPage - 1)}
                disabled={currentPage === 0}
                className="px-4 py-2 rounded-lg border border-gray-300 text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                Anterior
              </button>
              <span className="text-sm text-gray-500">
                {currentPage + 1} / {totalPages}
              </span>
              <button
                onClick={() => fetchClientes(query, currentPage + 1)}
                disabled={currentPage >= totalPages - 1}
                className="px-4 py-2 rounded-lg border border-gray-300 text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                Siguiente
              </button>
            </div>
          )}
        </>
      )}

      {/* Modal */}
      {modal && (
        <ClienteModal
          key={modal.type === 'detail' ? modal.cliente.id : 'new'}
          cliente={modal.type === 'detail' ? modal.cliente : undefined}
          onClose={() => setModal(null)}
          onSaved={handleSaved}
          showToast={showToast}
        />
      )}

      {/* Toast */}
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}
    </div>
  )
}
