import { Navigate, Route, Routes as RouterRoutes } from 'react-router-dom'
import PhoneShell from './components/PhoneShell.jsx'
import RequireRole from './components/RequireRole.jsx'
import Home from './pages/Home.jsx'
import Login from './pages/Login.jsx'
import RoutePage from './pages/RoutePage.jsx'
import Routes from './pages/Routes.jsx'
import Saved from './pages/Saved.jsx'
import Search from './pages/Search.jsx'
import ConductorLayout from './pages/conductor/ConductorLayout.jsx'
import Dashboard from './pages/conductor/Dashboard.jsx'
import History from './pages/conductor/History.jsx'
import Profile from './pages/conductor/Profile.jsx'
import Sent from './pages/conductor/Sent.jsx'
import AdminLayout from './pages/admin/AdminLayout.jsx'
import Overview from './pages/admin/Overview.jsx'
import RouteForm from './pages/admin/RouteForm.jsx'

export default function App() {
  return (
    <RouterRoutes>
      {/* Passengers: no login */}
      <Route element={<PhoneShell />}>
        <Route index element={<Home />} />
        <Route path="routes" element={<Routes />} />
        <Route path="routes/:id" element={<RoutePage />} />
        <Route path="search" element={<Search />} />
        <Route path="saved" element={<Saved />} />
        <Route path="login" element={<Login />} />

        {/* Conductors */}
        <Route element={<RequireRole role="conductor" />}>
          <Route path="conductor" element={<ConductorLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="history" element={<History />} />
            <Route path="profile" element={<Profile />} />
          </Route>
          <Route path="conductor/sent" element={<ConductorLayout />}>
            <Route index element={<Sent />} />
          </Route>
        </Route>
      </Route>

      {/* Admins */}
      <Route element={<RequireRole role="admin" />}>
        <Route path="admin" element={<AdminLayout />}>
          <Route index element={<Overview />} />
          <Route path="routes/new" element={<RouteForm />} />
          <Route path="routes/:id" element={<RouteForm />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </RouterRoutes>
  )
}
