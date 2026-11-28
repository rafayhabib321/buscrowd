import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import Icon from '../../components/Icon.jsx'
import { LogoMark } from '../../components/Logo.jsx'
import { useAuth } from '../../context/AuthContext.jsx'

// Sidebar + content for the admin screens (06 and 08). Desktop-first, stacks on a phone.
const LINKS = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/routes/new', label: 'Add route' },
]
const ANCHORS = [
  { href: '/admin#conductors', label: 'Conductors' },
  { href: '/admin#flagged', label: 'Flagged updates' },
  { href: '/admin#routes', label: 'Routes and buses' },
]

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const item = 'flex h-11 items-center rounded-[10px] px-3 text-sm'

  return (
    <div className="flex min-h-dvh flex-wrap bg-canvas">
      <aside className="flex w-full flex-col gap-6 bg-slate-900 p-4 text-slate-200 md:w-60 md:shrink-0 md:p-6">
        <div className="flex items-center gap-2.5 px-2">
          <LogoMark />
          <div>
            <div className="font-display text-xl font-bold leading-[22px] text-white">BusCrowd</div>
            <div className="text-xs text-slate-400">Admin · {user.name}</div>
          </div>
        </div>
        <nav aria-label="Admin" className="flex flex-row flex-wrap gap-1 md:flex-col">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                `${item} ${isActive ? 'bg-blue-700 font-semibold text-white' : 'font-medium text-slate-300 hover:bg-slate-800'}`
              }
            >
              {l.label}
            </NavLink>
          ))}
          {ANCHORS.map((a) => (
            <a key={a.href} href={a.href} className={`${item} font-medium text-slate-300 hover:bg-slate-800`}>
              {a.label}
            </a>
          ))}
        </nav>
        <button
          type="button"
          onClick={() => {
            logout()
            navigate('/login', { replace: true })
          }}
          className="mt-auto flex h-11 items-center gap-2 rounded-[10px] px-3 text-left text-sm font-medium text-slate-300 hover:bg-slate-800"
        >
          <Icon name="logout" size={18} />
          Log out
        </button>
      </aside>
      <main className="min-w-0 flex-1 basis-[560px] p-5 md:p-8">
        <div key={pathname} className="page-in">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
