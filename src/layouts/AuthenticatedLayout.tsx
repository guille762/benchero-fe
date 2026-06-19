import { useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Topbar from '../components/Topbar'
import Sidebar from '../components/Sidebar'

export default function AuthenticatedLayout() {
  const { isAuthenticated } = useAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  if (!isAuthenticated) return <Navigate to="/login" replace />

  return (
    <div className="min-h-screen bg-gray-50">
      <Topbar onMenuClick={() => setSidebarOpen(open => !open)} />

      {/* Overlay mobile: toca fuera del sidebar para cerrarlo */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-10 bg-black/40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <main className="md:ml-60 mt-16 p-6">
        <Outlet />
      </main>
    </div>
  )
}
