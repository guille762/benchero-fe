import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import AuthenticatedLayout from './layouts/AuthenticatedLayout'
import Login from './pages/Login'
import Home from './pages/Home'
import Reservas from './pages/Reservas'
import Clientes from './pages/Clientes'
import Configuracion from './pages/Configuracion'

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Ruta pública */}
        <Route path="/login" element={<Login />} />

        {/* Rutas protegidas: comparten el layout con topbar + sidebar */}
        <Route element={<AuthenticatedLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/reservas"      element={<Reservas />} />
          <Route path="/configuracion" element={<Configuracion />} />
          <Route path="/clientes"      element={<Clientes />} />
        </Route>

        {/* Cualquier ruta desconocida redirige al home */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  )
}
