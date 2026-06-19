import { useEffect, useState } from 'react'
import { Loader2, Save } from 'lucide-react'
import type { Configuracion } from '../types/configuracion'
import { configuracionService } from '../services/configuracionService'
import Toast, { type ToastType } from '../components/common/Toast'

export default function Configuracion() {
  const [config, setConfig]     = useState<Configuracion | null>(null)
  const [loading, setLoading]   = useState(true)
  const [saving, setSaving]     = useState(false)
  const [error, setError]       = useState<string | null>(null)
  const [toast, setToast]       = useState<{ message: string; type: ToastType } | null>(null)

  // Campos del formulario
  const [minimoFutbol5, setMinimoFutbol5]   = useState('')
  const [minimoFutbol11, setMinimoFutbol11] = useState('')

  useEffect(() => {
    configuracionService.obtener()
      .then(data => {
        setConfig(data)
        setMinimoFutbol5(String(data.minimoFutbol5))
        setMinimoFutbol11(String(data.minimoFutbol11))
      })
      .catch(() => setError('No se pudo cargar la configuración.'))
      .finally(() => setLoading(false))
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await configuracionService.modificar({
        minimoFutbol5: Number(minimoFutbol5),
        minimoFutbol11: Number(minimoFutbol11),
      })
      setToast({ message: 'Configuración guardada correctamente', type: 'success' })
    } catch (err) {
      setToast({
        message: err instanceof Error ? err.message : 'Error al guardar la configuración',
        type: 'error',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-lg mx-auto flex flex-col gap-6">
      <h1 className="text-2xl font-bold text-gray-800">Configuración</h1>

      {loading ? (
        <div className="flex items-center gap-2 text-gray-400 py-12 justify-center">
          <Loader2 size={20} className="animate-spin" />
          <span className="text-sm">Cargando configuración...</span>
        </div>
      ) : error ? (
        <p className="text-sm text-red-500 text-center py-8">{error}</p>
      ) : config && (
        <form onSubmit={handleSubmit} className="flex flex-col gap-6">

          {/* Jugadores mínimos */}
          <section className="bg-white border border-gray-200 rounded-2xl p-6 flex flex-col gap-5">
            <h2 className="text-base font-semibold text-gray-700">Jugadores mínimos por disciplina</h2>

            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="futbol5" className="text-sm font-medium text-gray-700">
                  Fútbol 5
                </label>
                <div className="flex items-center gap-3">
                  <input
                    id="futbol5"
                    type="number"
                    min={1}
                    value={minimoFutbol5}
                    onChange={e => setMinimoFutbol5(e.target.value)}
                    required
                    className="w-28 border border-gray-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  />
                  <span className="text-sm text-gray-400">jugadores</span>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="futbol11" className="text-sm font-medium text-gray-700">
                  Fútbol 11
                </label>
                <div className="flex items-center gap-3">
                  <input
                    id="futbol11"
                    type="number"
                    min={1}
                    value={minimoFutbol11}
                    onChange={e => setMinimoFutbol11(e.target.value)}
                    required
                    className="w-28 border border-gray-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  />
                  <span className="text-sm text-gray-400">jugadores</span>
                </div>
              </div>
            </div>
          </section>

          <button
            type="submit"
            disabled={saving}
            className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold rounded-xl py-3 text-sm transition cursor-pointer"
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            {saving ? 'Guardando...' : 'Guardar cambios'}
          </button>
        </form>
      )}

      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}
    </div>
  )
}
