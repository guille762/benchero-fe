import { NavLink } from 'react-router-dom'
import { Home, Calendar, Users, Settings } from 'lucide-react'

const NAV_ITEMS = [
  { label: 'Home',          path: '/',              icon: Home },
  { label: 'Reservas',      path: '/reservas',      icon: Calendar },
  { label: 'Clientes',      path: '/clientes',      icon: Users },
  { label: 'Configuración', path: '/configuracion', icon: Settings },
]

interface Props {
  isOpen: boolean
  onClose: () => void
}

export default function Sidebar({ isOpen, onClose }: Props) {
  return (
    <aside
      className={`
        fixed top-16 left-0 bottom-0 w-60 bg-white border-r border-gray-200 z-20
        flex flex-col
        transition-transform duration-200 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        md:translate-x-0
      `}
    >
      <nav className="flex-1 px-3 py-4 flex flex-col gap-1">
        {NAV_ITEMS.map(({ label, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-blue-50 text-blue-600'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}
