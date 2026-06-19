import { Menu, LogOut } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import bencheroBLogo from '../assets/benchero_b.png'

interface Props {
  onMenuClick: () => void
}

export default function Topbar({ onMenuClick }: Props) {
  const { logout } = useAuth()

  return (
    <header className="fixed top-0 left-0 right-0 h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 z-30">
      <div className="flex items-center gap-3">
        {/* Hamburger: solo visible en mobile */}
        <button
          onClick={onMenuClick}
          className="md:hidden p-2 rounded-lg text-gray-500 hover:bg-gray-100 transition"
          aria-label="Abrir menú"
        >
          <Menu size={20} />
        </button>

        <img src={bencheroBLogo} alt="Benchero" className="h-9 object-contain" />
      </div>

      <button
        onClick={logout}
        className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition cursor-pointer"
      >
        <LogOut size={16} />
        <span className="hidden sm:inline">Cerrar sesión</span>
      </button>
    </header>
  )
}
