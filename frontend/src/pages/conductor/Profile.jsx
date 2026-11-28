import { Link, useNavigate } from 'react-router-dom'
import ConductorHeader from '../../components/ConductorHeader.jsx'
import Icon from '../../components/Icon.jsx'
import { useAuth } from '../../context/AuthContext.jsx'

export default function Profile() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  return (
    <>
      <ConductorHeader />
      <div className="flex flex-col gap-3 px-5 pb-6 pt-4">
        <h1 className="font-display text-[26px] font-bold tracking-tight">Profile</h1>
        <dl className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white text-sm">
          {[
            ['Name', user.name],
            ['Email', user.email],
            ['Assigned bus', user.assignedBus?.code ?? 'Not assigned yet'],
          ].map(([label, value]) => (
            <div key={label} className="flex items-center justify-between gap-4 px-4 py-3">
              <dt className="text-slate-600">{label}</dt>
              <dd className="truncate font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
        <button
          type="button"
          onClick={() => {
            logout()
            navigate('/login', { replace: true })
          }}
          className="flex h-12 items-center justify-center gap-2 rounded-[14px] border border-slate-300 bg-white text-[15px] font-semibold"
        >
          <Icon name="logout" size={18} />
          Log out
        </button>
        <Link to="/" className="text-center text-sm font-semibold text-blue-700">
          View the passenger map
        </Link>
      </div>
    </>
  )
}
