import { NavLink } from 'react-router-dom'
import Icon from './Icon.jsx'

const TABS = [
  { to: '/conductor', label: 'Dashboard', icon: 'grid', end: true },
  { to: '/conductor/history', label: 'History', icon: 'clock' },
  { to: '/conductor/profile', label: 'Profile', icon: 'user' },
]

export default function ConductorNav() {
  return (
    <nav
      aria-label="Conductor"
      className="grid h-[72px] shrink-0 grid-cols-3 items-center border-t border-slate-200 bg-white px-2 pb-2"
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
