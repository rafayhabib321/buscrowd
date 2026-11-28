import { NavLink } from 'react-router-dom'
import Icon from './Icon.jsx'

// Passenger tabs. (The mockup's "Alerts" tab is left out: push notifications are not being built.)
const TABS = [
  { to: '/', label: 'Map', icon: 'map', end: true },
  { to: '/routes', label: 'Routes', icon: 'route' },
  { to: '/saved', label: 'Saved', icon: 'bookmark' },
  { to: '/conductor', label: 'Conductor', icon: 'user' },
]

export default function BottomNav() {
  return (
    <nav
      aria-label="Main"
      className="z-[1100] grid h-[76px] shrink-0 grid-cols-4 items-center border-t border-slate-200 bg-white px-2 pb-2"
    >
      {TABS.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.end}
          className={({ isActive }) =>
            `flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] ${
              isActive ? 'font-bold text-blue-700' : 'font-semibold text-slate-600'
            }`
          }
        >
          <Icon name={tab.icon} size={22} />
          {tab.label}
        </NavLink>
      ))}
    </nav>
  )
}
