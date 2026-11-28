import { Outlet } from 'react-router-dom'
import ConductorNav from '../../components/ConductorNav.jsx'

// Header + content + bottom tabs shared by the conductor screens.
export default function ConductorLayout() {
  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <Outlet />
      </div>
      <ConductorNav />
    </>
  )
}
